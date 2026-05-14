// E2EE 端到端加密服务
// 协议：Static-Static ECDH (P-256) + AES-256-GCM
// 私钥存 IndexedDB，公钥上传服务器

const DB_NAME = "fim_e2ee_db"
const DB_VERSION = 1
const STORE_NAME = "identity_keys"

// 内存缓存：conversationKeyMap[friendID] = CryptoKey
const conversationKeyMap = new Map<number, CryptoKey>()

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION)
        req.onerror = () => reject(req.error)
        req.onsuccess = () => resolve(req.result)
        req.onupgradeneeded = () => {
            const db = req.result
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME)
            }
        }
    })
}

async function dbGet(key: string): Promise<any> {
    const db = await openDB()
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly")
        const store = tx.objectStore(STORE_NAME)
        const req = store.get(key)
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
    })
}

async function dbSet(key: string, value: any): Promise<void> {
    const db = await openDB()
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite")
        const store = tx.objectStore(STORE_NAME)
        const req = store.put(value, key)
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
    })
}

// 生成 P-256 ECDH 身份密钥对
async function generateIdentityKeyPair(): Promise<CryptoKeyPair> {
    return crypto.subtle.generateKey(
        { name: "ECDH", namedCurve: "P-256" },
        true, // extractable (我们需要导出公钥上传)
        ["deriveBits", "deriveKey"]
    )
}

// 导出公钥为 SPKI base64
async function exportPublicKey(keyPair: CryptoKeyPair): Promise<string> {
    const spki = await crypto.subtle.exportKey("spki", keyPair.publicKey)
    return btoa(String.fromCharCode(...new Uint8Array(spki)))
}

// 从 base64 SPKI 导入公钥
async function importPublicKey(base64: string): Promise<CryptoKey> {
    const binary = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
    return crypto.subtle.importKey(
        "spki",
        binary.buffer,
        { name: "ECDH", namedCurve: "P-256" },
        false,
        []
    )
}

// 导出私钥为 PKCS8 (用于本地存储)
async function exportPrivateKey(privateKey: CryptoKey): Promise<string> {
    const pkcs8 = await crypto.subtle.exportKey("pkcs8", privateKey)
    return btoa(String.fromCharCode(...new Uint8Array(pkcs8)))
}

// 从 base64 PKCS8 导入私钥
async function importPrivateKey(base64: string): Promise<CryptoKey> {
    const binary = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
    return crypto.subtle.importKey(
        "pkcs8",
        binary.buffer,
        { name: "ECDH", namedCurve: "P-256" },
        false,
        ["deriveBits", "deriveKey"]
    )
}

// 导出完整密钥对到可存储对象
async function exportKeyPair(keyPair: CryptoKeyPair): Promise<{ privateKey: string; publicKey: string }> {
    const [privateKey, publicKey] = await Promise.all([
        exportPrivateKey(keyPair.privateKey),
        exportPublicKey(keyPair),
    ])
    return { privateKey, publicKey }
}

// 从存储对象导入密钥对
async function importKeyPair(data: { privateKey: string; publicKey: string }): Promise<CryptoKeyPair> {
    const [priv, pub] = await Promise.all([
        importPrivateKey(data.privateKey),
        importPublicKey(data.publicKey),
    ])
    return { privateKey: priv, publicKey: pub }
}

// 派生共享 AES-256-GCM 密钥（ECDH + SHA-256）
async function deriveSharedKey(myPrivateKey: CryptoKey, theirPublicKey: CryptoKey): Promise<CryptoKey> {
    // 1. ECDH 派生原始比特
    const sharedBits = await crypto.subtle.deriveBits(
        { name: "ECDH", public: theirPublicKey },
        myPrivateKey,
        256
    )
    // 2. SHA-256 哈希得到均匀分布的 256-bit key material
    const keyMaterial = await crypto.subtle.digest("SHA-256", sharedBits)
    // 3. 导入为 AES-GCM 密钥
    return crypto.subtle.importKey(
        "raw",
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
    )
}

// AES-GCM 加密
async function encrypt(plaintext: string, sharedKey: CryptoKey): Promise<{ ciphertext: string; iv: string }> {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encoder = new TextEncoder()
    const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        sharedKey,
        encoder.encode(plaintext)
    )
    return {
        ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
        iv: btoa(String.fromCharCode(...iv)),
    }
}

// AES-GCM 解密
async function decrypt(ciphertext: string, iv: string, sharedKey: CryptoKey): Promise<string> {
    const cipherBinary = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0))
    const ivBinary = Uint8Array.from(atob(iv), c => c.charCodeAt(0))
    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: ivBinary },
        sharedKey,
        cipherBinary.buffer
    )
    const decoder = new TextDecoder()
    return decoder.decode(decrypted)
}

// 获取或创建身份密钥对
async function getOrCreateIdentityKeys(): Promise<{ privateKey: CryptoKey; publicKeyBase64: string }> {
    let stored = await dbGet("identity_key_pair") as { privateKey: string; publicKey: string } | undefined
    if (!stored) {
        const keyPair = await generateIdentityKeyPair()
        stored = await exportKeyPair(keyPair)
        await dbSet("identity_key_pair", stored)
    }
    const keyPair = await importKeyPair(stored)
    return {
        privateKey: keyPair.privateKey,
        publicKeyBase64: stored.publicKey,
    }
}

// 获取某会话的共享密钥（带内存缓存）
async function getConversationKey(
    friendID: number,
    friendPublicKeyBase64: string
): Promise<CryptoKey> {
    const cached = conversationKeyMap.get(friendID)
    if (cached) return cached

    if (!friendPublicKeyBase64) {
        throw new Error("对方未开启加密通信")
    }

    const { privateKey } = await getOrCreateIdentityKeys()
    const theirPublicKey = await importPublicKey(friendPublicKeyBase64)
    const sharedKey = await deriveSharedKey(privateKey, theirPublicKey)
    conversationKeyMap.set(friendID, sharedKey)
    return sharedKey
}

// 清除某会话的缓存密钥（切换好友或重新登录时）
function clearConversationKey(friendID: number) {
    conversationKeyMap.delete(friendID)
}

function clearAllConversationKeys() {
    conversationKeyMap.clear()
}

export const e2eeService = {
    getOrCreateIdentityKeys,
    getConversationKey,
    clearConversationKey,
    clearAllConversationKeys,
    encrypt,
    decrypt,
    exportPublicKey,
    importPublicKey,
    deriveSharedKey,
}

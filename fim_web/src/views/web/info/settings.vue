<script setup lang="ts">
import {useStore} from "@/stores";
import {userInfoUpdateApi, invisibleListApi, invisibleDeleteApi, safePinUpdateApi, type invisibleInfo} from "@/api/user_api";
import {ElMessage, ElMessageBox} from "element-plus";
import {ref} from "vue";

const store = useStore()

function themeChange(){
  console.log(store.theme)
  store.setTheme(store.theme)
}

async function updateConf(field: 'hideIP' | 'hideTyping' | 'disableReadReceipt', val: boolean) {
  const res = await userInfoUpdateApi({ [field]: val })
  if (res.code) {
    ElMessage.error(res.msg)
    return
  }
  if (store.userConfInfo) {
    store.userConfInfo[field] = val
  }
  ElMessage.success('设置已保存')
}

const invisibleDrawerVisible = ref(false)
const invisibleList = ref<invisibleInfo[]>([])
const invisibleLoading = ref(false)

async function openInvisibleDrawer() {
  invisibleDrawerVisible.value = true
  await loadInvisibleList()
}

async function loadInvisibleList() {
  invisibleLoading.value = true
  try {
    const res = await invisibleListApi()
    if (res.code) {
      ElMessage.error(res.msg)
      return
    }
    invisibleList.value = res.data?.list || []
  } finally {
    invisibleLoading.value = false
  }
}

async function removeInvisible(item: invisibleInfo) {
  try {
    await ElMessageBox.confirm(`确定取消对 ${item.nickname} 的隐身吗？`, '取消隐身', {
      confirmButtonText: '确定',
      cancelButtonText: '再想想',
      type: 'warning',
    })
  } catch {
    return
  }
  const res = await invisibleDeleteApi(item.invisibleUserID)
  if (res.code) {
    ElMessage.error(res.msg)
    return
  }
  ElMessage.success('已取消隐身')
  invisibleList.value = invisibleList.value.filter(i => i.invisibleUserID !== item.invisibleUserID)
}

const pinDialogVisible = ref(false)
const pinForm = ref({ pin: '', confirm: '' })
const pinSaving = ref(false)

function openPinDialog() {
  pinForm.value = { pin: '', confirm: '' }
  pinDialogVisible.value = true
}

async function submitPin() {
  if (!pinForm.value.pin || pinForm.value.pin.length < 4) {
    ElMessage.warning('密码至少 4 位')
    return
  }
  if (pinForm.value.pin !== pinForm.value.confirm) {
    ElMessage.warning('两次输入不一致')
    return
  }
  pinSaving.value = true
  try {
    const res = await safePinUpdateApi(pinForm.value.pin)
    if (res.code) {
      ElMessage.error(res.msg)
      return
    }
    ElMessage.success('保险箱密码已保存')
    pinDialogVisible.value = false
  } finally {
    pinSaving.value = false
  }
}

</script>

<template>
  <div class="my_info_view">
    <el-form-item label="主题设置">
      <el-checkbox @change="themeChange" v-model="store.theme">{{ store.theme ? "白天模式" : "暗黑模式" }}</el-checkbox>
    </el-form-item>
    <div class="privacy_section">
      <h4>隐私设置</h4>
      <el-form-item label="隐藏IP">
        <el-switch
          :model-value="store.userConfInfo?.hideIP"
          @update:model-value="(v: boolean) => updateConf('hideIP', v)"
        />
      </el-form-item>
      <el-form-item label="隐藏输入状态">
        <el-switch
          :model-value="store.userConfInfo?.hideTyping"
          @update:model-value="(v: boolean) => updateConf('hideTyping', v)"
        />
      </el-form-item>
      <el-form-item label="关闭已读回执">
        <el-switch
          :model-value="store.userConfInfo?.disableReadReceipt"
          @update:model-value="(v: boolean) => updateConf('disableReadReceipt', v)"
        />
      </el-form-item>
      <el-form-item label="隐身管理">
        <el-button size="small" @click="openInvisibleDrawer">已对其隐身的好友</el-button>
      </el-form-item>
      <el-form-item label="保险箱密码">
        <el-button size="small" type="primary" plain @click="openPinDialog">设置/修改</el-button>
      </el-form-item>
    </div>
    <el-form-item label="退出登陆">
      <el-button type="danger" size="small" @click="store.logout">退出登陆</el-button>
    </el-form-item>

    <el-drawer
      v-model="invisibleDrawerVisible"
      title="已对其隐身的好友"
      direction="rtl"
      size="360px"
    >
      <div v-loading="invisibleLoading" class="invisible_drawer">
        <div v-if="!invisibleLoading && invisibleList.length === 0" class="empty">
          暂未对任何好友隐身
        </div>
        <div
          v-for="item in invisibleList"
          :key="item.invisibleUserID"
          class="invisible_row"
        >
          <el-avatar :size="36" shape="square" :src="item.avatar" />
          <div class="meta">
            <div class="nickname">{{ item.nickname }}</div>
            <div class="hint">ID: {{ item.invisibleUserID }}</div>
          </div>
          <el-button size="small" type="warning" plain @click="removeInvisible(item)">
            取消隐身
          </el-button>
        </div>
      </div>
    </el-drawer>

    <el-dialog v-model="pinDialogVisible" title="设置保险箱密码" width="360px">
      <el-form>
        <el-form-item label="新密码">
          <el-input v-model="pinForm.pin" type="password" placeholder="至少 4 位" show-password />
        </el-form-item>
        <el-form-item label="确认密码">
          <el-input v-model="pinForm.confirm" type="password" placeholder="再次输入" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pinDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="pinSaving" @click="submitPin">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.privacy_section {
  margin: 16px 0;
  padding: 12px;
  border: 1px solid var(--border_color);
  border-radius: 8px;
}
.privacy_section h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: var(--text_color);
}
.invisible_drawer {
  padding: 0 8px;
}
.invisible_row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 4px;
  border-bottom: 1px solid var(--border_color);
}
.invisible_row .meta {
  flex: 1;
  min-width: 0;
}
.invisible_row .nickname {
  font-size: 14px;
  color: var(--text_color);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.invisible_row .hint {
  font-size: 12px;
  color: var(--text_color);
  opacity: 0.6;
}
.empty {
  padding: 32px 0;
  text-align: center;
  color: var(--text_color);
  opacity: 0.6;
  font-size: 13px;
}
</style>
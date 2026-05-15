import { ref, reactive } from "vue"
import { Msg } from "./send_msg"
import type { msgType, videoCallMsg } from "@/types/msg"
import { ElMessage } from "element-plus"

export interface PeerInfo {
    userID: number
    nickname: string
    pc: RTCPeerConnection
    stream?: MediaStream
    hasStream: boolean
    connected: boolean
    videoSender?: RTCRtpSender
}

export interface IncomingCallInfo {
    groupID: number
    callID: string
    callerID: number
    callerName: string
}

export class GroupCallManager {
    active = ref(false)
    callID = ref("")
    groupID = ref(0)
    isCaller = ref(false)
    callerID = ref(0)
    callerName = ref("")
    localStream = ref<MediaStream | null>(null)
    peers = ref<PeerInfo[]>([])
    incomingCall = ref<IncomingCallInfo | null>(null)
    micEnabled = ref(true)
    camEnabled = ref(true)
    isSharing = ref(false)

    private msg: Msg | null = null
    private screenStream: MediaStream | null = null
    private myUserID = 0
    private myNickname = ""
    private callStartTime = 0

    init(userID: number, nickname: string) {
        this.myUserID = userID
        this.myNickname = nickname
    }

    async startCall(groupID: number) {
        if (this.active.value) {
            ElMessage.warning("您已经在通话中")
            return
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
            this.localStream.value = stream

            this.callID.value = this.generateCallID()
            this.groupID.value = groupID
            this.isCaller.value = true
            this.callerID.value = this.myUserID
            this.callerName.value = this.myNickname
            this.active.value = true
            this.micEnabled.value = true
            this.camEnabled.value = true
            this.callStartTime = Date.now()

            this.msg = new Msg("group")
            this.msg.videoCallMsg(groupID, {
                flag: 0,
                type: "group_call_init",
                callID: this.callID.value,
                callerID: this.myUserID,
                callerName: this.myNickname,
                data: { callID: this.callID.value, callerID: this.myUserID, callerName: this.myNickname }
            })
            ElMessage.success("已发起群视频通话")
        } catch (err: any) {
            console.error("[GroupCall] startCall failed:", err)
            ElMessage.error("无法获取摄像头: " + err.message)
            this.cleanup()
        }
    }

    async joinCall(groupID: number, callID: string) {
        if (this.active.value) {
            ElMessage.warning("您已经在通话中")
            return
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
            this.localStream.value = stream

            this.callID.value = callID
            this.groupID.value = groupID
            this.isCaller.value = false
            this.active.value = true
            this.micEnabled.value = true
            this.camEnabled.value = true
            this.incomingCall.value = null

            this.msg = new Msg("group")
            this.msg.videoCallMsg(groupID, {
                flag: 3,
                type: "group_call_join",
                callID: callID
            })
        } catch (err: any) {
            console.error("[GroupCall] joinCall failed:", err)
            ElMessage.error("无法获取摄像头: " + err.message)
            this.cleanup()
        }
    }

    declineCall() {
        if (this.incomingCall.value) {
            const { groupID, callID } = this.incomingCall.value
            const msg = new Msg("group")
            msg.videoCallMsg(groupID, {
                flag: 6,
                type: "group_call_reject",
                callID
            })
            this.incomingCall.value = null
        }
    }

    leaveCall() {
        if (!this.active.value) return
        if (this.msg && this.groupID.value) {
            this.msg.videoCallMsg(this.groupID.value, {
                flag: 4,
                type: "group_call_leave",
                callID: this.callID.value
            })
        }
        this.cleanup()
    }

    endCall() {
        if (!this.isCaller.value) {
            this.leaveCall()
            return
        }
        if (this.msg && this.groupID.value) {
            this.msg.videoCallMsg(this.groupID.value, {
                flag: 5,
                type: "group_call_end",
                callID: this.callID.value
            })
            // 发送文字记录到群聊
            const duration = this.callStartTime ? this.formatDuration(Date.now() - this.callStartTime) : ""
            this.msg.textMsg(this.groupID.value, "[群视频通话已结束]" + (duration ? " " + duration : ""))
        }
        this.cleanup()
    }

    private formatDuration(ms: number): string {
        const s = Math.floor(ms / 1000)
        const m = Math.floor(s / 60)
        const h = Math.floor(m / 60)
        const mm = m % 60
        const ss = s % 60
        if (h > 0) return h + ":" + String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0")
        return String(mm).padStart(2, "0") + ":" + String(ss).padStart(2, "0")
    }

    toggleMic() {
        if (!this.localStream.value) return
        const audioTrack = this.localStream.value.getAudioTracks()[0]
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled
            this.micEnabled.value = audioTrack.enabled
        }
    }

    toggleCam() {
        if (!this.localStream.value) return
        const videoTrack = this.localStream.value.getVideoTracks()[0]
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled
            this.camEnabled.value = videoTrack.enabled
        }
    }

    async startScreenShare() {
        if (this.isSharing.value) return
        try {
            this.screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
            this.isSharing.value = true
            const screenTrack = this.screenStream.getVideoTracks()[0]
            // 替换所有 peer 的视频轨道
            this.peers.value.forEach(peer => {
                if (peer.videoSender) {
                    peer.videoSender.replaceTrack(screenTrack)
                }
            })
            // 用户点浏览器的"停止共享"时触发
            screenTrack.onended = () => this.stopScreenShare()
        } catch (err) {
            console.error("[GroupCall] startScreenShare failed:", err)
        }
    }

    stopScreenShare() {
        if (!this.isSharing.value) return
        this.isSharing.value = false
        // 恢复摄像头
        const camTrack = this.localStream.value?.getVideoTracks()[0]
        if (camTrack) {
            this.peers.value.forEach(peer => {
                if (peer.videoSender) {
                    peer.videoSender.replaceTrack(camTrack)
                }
            })
        }
        this.screenStream?.getTracks().forEach(t => t.stop())
        this.screenStream = null
    }

    handleSignal(data: any) {
        const msg = data.msg as msgType
        if (msg.type !== 7 || !msg.videoCallMsg) return

        const vc = msg.videoCallMsg
        // 兜底：旧版后端可能丢失 callID/callerID/callerName，从 data 里取
        const callID = vc.callID || (vc.data as any)?.callID || ""
        const callerID = vc.callerID || (vc.data as any)?.callerID || 0
        const callerName = vc.callerName || (vc.data as any)?.callerName || ""
        console.log("[GC] handleSignal ENTER callID=", callID, "myCallID=", this.callID.value, "flag=", vc.flag, "type=", vc.type, "active=", this.active.value, "myUserID=", this.myUserID, "fromUserID=", data.userID)

        if (callID && callID !== this.callID.value) {
            console.log("[GC] different callID branch, checking: active=", this.active.value, "flag=", vc.flag, "type=", vc.type)
            if (!this.active.value && vc.flag === 0 && vc.type === "group_call_init") {
                console.log("[GC] ✅ INCOMING CALL! caller=", callerName, "groupID=", data.groupID, "callID=", callID)
                this.incomingCall.value = {
                    groupID: data.groupID || 0,
                    callID: callID,
                    callerID,
                    callerName
                }
            } else {
                console.log("[GC] incoming conditions NOT met, returning. active=", this.active.value, "flag=", vc.flag, "type=", vc.type)
            }
            return
        }

        const fromUserID = data.userID as number
        if (!fromUserID || fromUserID === this.myUserID) return

        const fromNickname = data.userNickname || ""
        console.log("[GroupCall] handleSignal flag=", vc.flag, "type=", vc.type, "fromUserID=", fromUserID, "nickname=", fromNickname, "active=", this.active.value)
        switch (vc.flag) {
            case 3:
                if (vc.type === "group_call_join" && this.active.value) {
                    console.log("[GroupCall] user joined, creating PC for", fromUserID)
                    this.handleUserJoined(fromUserID, fromNickname)
                }
                break
            case 4:
                if (vc.type === "group_call_leave") {
                    this.removePeer(fromUserID)
                }
                break
            case 5:
                if (vc.type === "group_call_end") {
                    ElMessage.info("通话已结束")
                    this.cleanup()
                }
                break
            case 9:
                this.handleWebRTCSignal(vc, fromUserID, fromNickname)
                break
        }
    }

    private async handleUserJoined(userID: number, nickname: string) {
        if (this.findPeer(userID)) return
        await this.createPeerConnection(userID, nickname)
        await this.sendOffer(userID)
    }

    private async handleWebRTCSignal(vc: videoCallMsg, fromUserID: number, fromNickname: string = "") {
        // 旧后端会丢 targetUserID/callID 等字段，统一从 data 兜底
        const targetUserID = vc.targetUserID || (vc.data as any)?._targetUserID || 0
        const peer = this.findPeer(fromUserID)

        console.log("[GC] signal type=", vc.type, "from=", fromUserID, "target=", targetUserID, "myID=", this.myUserID, "peerExists=", !!peer)

        // 有 targetUserID 且不匹配 → 不是给我的，跳过
        if (targetUserID && targetUserID !== this.myUserID) {
            console.log("[GC] SKIP - target mismatch")
            return
        }

        if (vc.type === "offer") {
            if (vc.data) {
                if (!peer) {
                    await this.createPeerConnection(fromUserID, fromNickname)
                }
                await this.handleOffer(fromUserID, vc.data)
            }
            return
        }

        // answer/ice: 必须有已存在的 peer
        if (!peer) {
            console.log("[GC] SKIP - no peer for", fromUserID)
            return
        }

        if (vc.type === "answer") {
            // 只在 offerer 状态接收 answer，避免重复处理
            if (peer.pc.signalingState !== "have-local-offer") {
                console.warn("[GC] SKIP answer - state:", peer.pc.signalingState)
                return
            }
            if (vc.data) {
                await this.handleAnswer(fromUserID, vc.data)
            }
        } else if (vc.type === "ice") {
            if (vc.data) {
                try {
                    await this.handleIceCandidate(fromUserID, vc.data)
                } catch (e) {
                    console.warn("[GC] ICE fail for", fromUserID, e)
                }
            }
        }
    }

    private async createPeerConnection(targetUserID: number, targetNickname: string) {
        if (this.findPeer(targetUserID)) return

        const pc = new RTCPeerConnection({
            iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
        })

        let videoSender: RTCRtpSender | undefined
        if (this.localStream.value) {
            this.localStream.value.getTracks().forEach(track => {
                const sender = pc.addTrack(track, this.localStream.value!)
                if (track.kind === 'video') videoSender = sender
            })
        }

        pc.onicecandidate = (event) => {
            if (event.candidate && this.msg) {
                const candidateJson = event.candidate.toJSON()
                // 嵌入 _targetUserID，旧后端不会丢失 data 内字段
                ;(candidateJson as any)._targetUserID = targetUserID
                this.msg.videoCallMsg(this.groupID.value, {
                    flag: 9,
                    type: "ice",
                    callID: this.callID.value,
                    targetUserID: targetUserID,
                    data: candidateJson
                })
            }
        }

        pc.ontrack = (event) => {
            const peer = this.findPeer(targetUserID)
            if (peer) {
                peer.stream = event.streams[0]
                peer.hasStream = true
            }
        }

        pc.onconnectionstatechange = () => {
            if (pc.connectionState === "disconnected" || pc.connectionState === "failed" || pc.connectionState === "closed") {
                const peer = this.findPeer(targetUserID)
                if (peer) { peer.connected = false }
            }
            if (pc.connectionState === "connected") {
                const peer = this.findPeer(targetUserID)
                if (peer) { peer.connected = true }
            }
        }

        this.peers.value.push(reactive({
            userID: targetUserID,
            nickname: targetNickname,
            pc,
            hasStream: false,
            connected: false,
            videoSender
        }))
    }

    private async sendOffer(targetUserID: number) {
        const peer = this.findPeer(targetUserID)
        if (!peer) return

        try {
            const offer: any = await peer.pc.createOffer()
            await peer.pc.setLocalDescription(offer)
            offer._targetUserID = targetUserID
            if (this.msg) {
                this.msg.videoCallMsg(this.groupID.value, {
                    flag: 9,
                    type: "offer",
                    callID: this.callID.value,
                    targetUserID: targetUserID,
                    data: offer
                })
            }
        } catch (err) {
            console.error("[GroupCall] sendOffer failed:", err)
        }
    }

    private async handleOffer(fromUserID: number, offer: RTCSessionDescriptionInit) {
        const peer = this.findPeer(fromUserID)
        if (!peer) return

        try {
            await peer.pc.setRemoteDescription(new RTCSessionDescription(offer))
            const answer: any = await peer.pc.createAnswer()
            await peer.pc.setLocalDescription(answer)
            answer._targetUserID = fromUserID
            if (this.msg) {
                this.msg.videoCallMsg(this.groupID.value, {
                    flag: 9,
                    type: "answer",
                    callID: this.callID.value,
                    targetUserID: fromUserID,
                    data: answer
                })
            }
        } catch (err) {
            console.error("[GroupCall] handleOffer failed:", err)
        }
    }

    private async handleAnswer(fromUserID: number, answer: RTCSessionDescriptionInit) {
        const peer = this.findPeer(fromUserID)
        if (!peer) return

        try {
            await peer.pc.setRemoteDescription(new RTCSessionDescription(answer))
        } catch (err) {
            console.error("[GroupCall] handleAnswer failed:", err)
        }
    }

    private async handleIceCandidate(fromUserID: number, candidate: RTCIceCandidateInit) {
        const peer = this.findPeer(fromUserID)
        if (!peer) return

        try {
            await peer.pc.addIceCandidate(new RTCIceCandidate(candidate))
        } catch (err) {
            console.error("[GroupCall] handleIceCandidate failed:", err)
        }
    }

    private findPeer(userID: number): PeerInfo | undefined {
        return this.peers.value.find(p => p.userID === userID)
    }

    private removePeer(userID: number) {
        const idx = this.peers.value.findIndex(p => p.userID === userID)
        if (idx >= 0) {
            const peer = this.peers.value[idx]
            try { peer.pc.close() } catch (e) {}
            this.peers.value.splice(idx, 1)
        }
    }

    private cleanup() {
        this.peers.value.forEach(peer => {
            try { peer.pc.close() } catch (e) {}
        })
        this.peers.value = []

        if (this.localStream.value) {
            this.localStream.value.getTracks().forEach(track => track.stop())
            this.localStream.value = null
        }

        this.active.value = false
        this.callID.value = ""
        this.groupID.value = 0
        this.isCaller.value = false
        this.callerID.value = 0
        this.callerName.value = ""
        this.incomingCall.value = null
        this.micEnabled.value = true
        this.camEnabled.value = true
        this.callStartTime = 0
        this.isSharing.value = false
        this.screenStream?.getTracks().forEach(t => t.stop())
        this.screenStream = null
        this.msg = null
    }

    private generateCallID(): string {
        return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
    }
}

export const groupCallManager = new GroupCallManager()

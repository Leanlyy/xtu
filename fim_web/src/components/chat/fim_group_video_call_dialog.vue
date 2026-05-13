<script setup lang="ts">
import { ref, computed } from "vue"
import { groupCallManager } from "@/service/group_call_manager"
import { useStore } from "@/stores"

const store = useStore()
const isMinimized = ref(false)
const isFullscreen = ref(false)

// 拖拽相关
const winH = window.innerHeight
const winW = window.innerWidth
const miniPos = ref({ x: (winW - 240) / 2, y: (winH - 212) / 2 })
let dragging = false
let dragStart = { x: 0, y: 0, posX: 0, posY: 0 }

const miniStyle = computed(() => {
  if (isFullscreen.value) return {}
  if (isMinimized.value) return { left: miniPos.value.x + 'px', top: miniPos.value.y + 'px' }
  return {}
})

function onDragStart(e: MouseEvent | TouchEvent) {
  if (!isMinimized.value) return
  dragging = true
  const ev = e instanceof MouseEvent ? e : e.touches[0]
  dragStart = { x: ev.clientX, y: ev.clientY, posX: miniPos.value.x, posY: miniPos.value.y }
  document.addEventListener('mousemove', onDragMove)
  document.addEventListener('mouseup', onDragEnd)
  document.addEventListener('touchmove', onDragMove, { passive: false })
  document.addEventListener('touchend', onDragEnd)
}

function onDragMove(e: MouseEvent | TouchEvent) {
  if (!dragging) return
  e.preventDefault()
  const ev = e instanceof MouseEvent ? e : e.touches[0]
  miniPos.value.x = dragStart.posX + (ev.clientX - dragStart.x)
  miniPos.value.y = dragStart.posY + (ev.clientY - dragStart.y)
}

function onDragEnd() {
  dragging = false
  document.removeEventListener('mousemove', onDragMove)
  document.removeEventListener('mouseup', onDragEnd)
  document.removeEventListener('touchmove', onDragMove)
  document.removeEventListener('touchend', onDragEnd)
}

function onHangup() {
  groupCallManager.endCall()
  isMinimized.value = false
}

function onLeave() {
  groupCallManager.leaveCall()
  isMinimized.value = false
}

function toggleMic() { groupCallManager.toggleMic() }
function toggleCam() { groupCallManager.toggleCam() }
function toggleScreen() { groupCallManager.isSharing.value ? groupCallManager.stopScreenShare() : groupCallManager.startScreenShare() }
</script>

<template>
  <!-- 全屏模式 -->
  <el-dialog
    v-if="isFullscreen"
    v-model="groupCallManager.active.value"
    width="100%"
    :show-close="false"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    class="group_video_dialog"
    align-center
  >
    <div class="gv_container gv_fullscreen">
      <div class="gv_top_btns">
        <div class="gv_top_btn" @click="isFullscreen = false"><span>×</span></div>
        <div class="gv_top_btn" @click="isMinimized = true"><span>—</span></div>
      </div>
      <div class="gv_grid" :class="'gv_grid_' + Math.min(Math.max(groupCallManager.peers.value.length, 1), 6)">
        <div v-if="groupCallManager.peers.value.length === 0" class="gv_tile">
          <video :srcObject="groupCallManager.localStream.value" autoplay muted playsinline></video>
          <div class="gv_name">我</div>
        </div>
        <div v-for="peer in groupCallManager.peers.value" :key="peer.userID" class="gv_tile">
          <video :srcObject="peer.stream" autoplay playsinline></video>
          <div class="gv_name">{{ peer.nickname || '用户' + peer.userID }}</div>
          <div v-if="!peer.connected" class="gv_connecting">连接中...</div>
        </div>
      </div>
      <div v-if="groupCallManager.peers.value.length > 0" class="gv_pip">
        <video :srcObject="groupCallManager.localStream.value" autoplay muted playsinline></video>
        <div class="gv_pip_label">我</div>
      </div>
      <div class="gv_ctrl">
        <div class="gv_ctrl_btn" :class="{ off: !groupCallManager.micEnabled.value }" @click="toggleMic"><i class="iconfont icon-luyin"></i><span>{{ groupCallManager.micEnabled.value ? '静音' : '取消静音' }}</span></div>
        <div class="gv_ctrl_btn" :class="{ off: !groupCallManager.camEnabled.value }" @click="toggleCam"><i class="icon-cam"><span></span></i><span>{{ groupCallManager.camEnabled.value ? '关摄像头' : '开摄像头' }}</span></div>
        <div class="gv_ctrl_btn" :class="{ off: groupCallManager.isSharing.value }" @click="toggleScreen"><i class="iconfont icon-shipin"></i><span>{{ groupCallManager.isSharing.value ? '停止共享' : '共享屏幕' }}</span></div>
        <div class="gv_ctrl_btn hang" @click="groupCallManager.isCaller.value ? onHangup() : onLeave()"><i class="iconfont icon-shipin"></i><span>{{ groupCallManager.isCaller.value ? '结束' : '离开' }}</span></div>
      </div>
    </div>
  </el-dialog>

  <!-- 窗口/缩小模式（普通div，不抢焦点） -->
  <div v-if="groupCallManager.active.value && !isFullscreen" class="gv_container gv_window" :class="{ gv_mini: isMinimized }" :style="miniStyle">
    <div v-if="!isMinimized" class="gv_top_btns">
      <div class="gv_top_btn" @click="isFullscreen = true"><span>+</span></div>
      <div class="gv_top_btn" @click="isMinimized = true"><span>—</span></div>
    </div>
    <div v-if="isMinimized" class="gv_mini_video" @mousedown="onDragStart" @touchstart="onDragStart">
      <video :srcObject="groupCallManager.localStream.value" autoplay muted playsinline></video>
    </div>
    <div v-if="!isMinimized" class="gv_grid" :class="'gv_grid_' + Math.min(Math.max(groupCallManager.peers.value.length, 1), 6)">
      <div v-if="groupCallManager.peers.value.length === 0" class="gv_tile">
        <video :srcObject="groupCallManager.localStream.value" autoplay muted playsinline></video>
        <div class="gv_name">我</div>
      </div>
      <div v-for="peer in groupCallManager.peers.value" :key="peer.userID" class="gv_tile">
        <video :srcObject="peer.stream" autoplay playsinline></video>
        <div class="gv_name">{{ peer.nickname || '用户' + peer.userID }}</div>
        <div v-if="!peer.connected" class="gv_connecting">连接中...</div>
      </div>
    </div>
    <div v-if="!isMinimized && groupCallManager.peers.value.length > 0" class="gv_pip">
      <video :srcObject="groupCallManager.localStream.value" autoplay muted playsinline></video>
      <div class="gv_pip_label">我</div>
    </div>
    <div class="gv_ctrl" :class="{ gv_ctrl_mini: isMinimized }">
      <template v-if="!isMinimized">
        <div class="gv_ctrl_btn" :class="{ off: !groupCallManager.micEnabled.value }" @click="toggleMic"><i class="iconfont icon-luyin"></i><span>{{ groupCallManager.micEnabled.value ? '静音' : '取消静音' }}</span></div>
        <div class="gv_ctrl_btn" :class="{ off: !groupCallManager.camEnabled.value }" @click="toggleCam"><i class="icon-cam"><span></span></i><span>{{ groupCallManager.camEnabled.value ? '关摄像头' : '开摄像头' }}</span></div>
        <div class="gv_ctrl_btn" :class="{ off: groupCallManager.isSharing.value }" @click="toggleScreen"><i class="iconfont icon-shipin"></i><span>{{ groupCallManager.isSharing.value ? '停止共享' : '共享屏幕' }}</span></div>
        <div class="gv_ctrl_btn hang" @click="groupCallManager.isCaller.value ? onHangup() : onLeave()"><i class="iconfont icon-shipin"></i><span>{{ groupCallManager.isCaller.value ? '结束' : '离开' }}</span></div>
      </template>
      <template v-else>
        <div class="gv_ctrl_btn" @click="isMinimized = false"><i class="iconfont icon-shipin"></i><span>展开</span></div>
        <div class="gv_ctrl_btn hang" @click="groupCallManager.isCaller.value ? onHangup() : onLeave()"><i class="iconfont icon-shipin"></i><span>{{ groupCallManager.isCaller.value ? '结束' : '离开' }}</span></div>
      </template>
    </div>
  </div>
</template>

<style lang="scss">
.group_video_dialog {
  .el-dialog { margin: 0; border-radius: 0; background: #1a1a1a; }
  .el-dialog__header { display: none; }
  .el-dialog__body { padding: 0; height: 100vh; }
}

.gv_container {
  position: relative;
  background: #1a1a1a;
  overflow: hidden;
  border-radius: 8px;
}

.gv_fullscreen {
  width: 100vw;
  height: 100vh;
  border-radius: 0;
}

.gv_window {
  width: 800px;
  height: 500px;
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 1000;
  box-shadow: 0 4px 20px rgba(0,0,0,0.4);
}

.gv_mini {
  width: 240px;
  height: 212px;
  position: fixed;
  transform: none;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
}

// grid
.gv_grid {
  width: 100%;
  height: calc(100% - 80px);
  display: grid; gap: 4px; padding: 4px;
  &.gv_grid_0, &.gv_grid_1 { grid-template-columns: 1fr; grid-template-rows: 1fr; }
  &.gv_grid_2 { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr; }
  &.gv_grid_3, &.gv_grid_4 { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
  &.gv_grid_5, &.gv_grid_6 { grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(2, 1fr); }
}

.gv_tile {
  position: relative; background: #333; border-radius: 8px; overflow: hidden;
  video { width: 100%; height: 100%; object-fit: cover; }
}

.gv_name {
  position: absolute; bottom: 8px; left: 8px; color: #fff; font-size: 14px;
  background: rgba(0,0,0,0.5); padding: 2px 8px; border-radius: 4px;
}

.gv_connecting {
  position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); color: #fff; font-size: 14px;
}

// top buttons
.gv_top_btns { position: absolute; top: 12px; left: 12px; z-index: 20; display: flex; gap: 8px; }

.gv_top_btn {
  width: 32px; height: 32px; border-radius: 50%; background: rgba(0,0,0,0.5);
  display: flex; justify-content: center; align-items: center; cursor: pointer;
  span { color: #fff; font-size: 18px; font-weight: bold; line-height: 1; }
  &:hover { background: rgba(0,0,0,0.7); }
}

// pip
.gv_pip {
  position: absolute; bottom: 90px; right: 16px; width: 160px; height: 120px;
  border-radius: 8px; overflow: hidden; border: 2px solid rgba(255,255,255,0.3); z-index: 10;
  video { width: 100%; height: 100%; object-fit: cover; }
}

.gv_pip_label {
  position: absolute; bottom: 4px; left: 4px; color: #fff; font-size: 12px;
  background: rgba(0,0,0,0.5); padding: 2px 6px; border-radius: 4px;
}

// mini video
.gv_mini_video {
  width: 100%; height: calc(100% - 56px); overflow: hidden; cursor: move;
  video { width: 100%; height: 100%; object-fit: cover; }
}

// controls
.gv_ctrl {
  position: absolute; bottom: 0; left: 0; right: 0; height: 80px;
  display: flex; justify-content: center; align-items: center; gap: 24px;
  background: rgba(0,0,0,0.6);

  &.gv_ctrl_mini { height: 56px; gap: 16px; }
}

.gv_ctrl_btn {
  display: flex; flex-direction: column; align-items: center; cursor: pointer; color: #fff;
  i { width: 48px; height: 48px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; justify-content: center; align-items: center; font-size: 22px; margin-bottom: 4px; transition: 0.3s; }
  span { font-size: 12px; }
  &:hover i { background: rgba(255,255,255,0.3); }
  &.off i { background: #a0a0a0; }
  &.off { opacity: 0.6; }
  &.hang i { background: #d71345; }
}

// Responsive
// custom camera/projector icon
.icon-cam {
  width: 48px; height: 48px; border-radius: 50%;
  background: rgba(255,255,255,0.2); display: flex;
  justify-content: center; align-items: center;
  margin-bottom: 4px; transition: 0.3s;
  span {
    display: block;
    width: 18px; height: 13px;
    border: 2px solid #fff; border-radius: 2px;
    position: relative;
    &::after {
      content: ""; display: block;
      width: 7px; height: 7px;
      border: 2px solid #fff; border-radius: 50%;
      position: absolute; top: -5px; left: 50%;
      transform: translateX(-50%);
      background: #1a1a1a;
    }
  }
}
.gv_ctrl_btn:hover .icon-cam { background: rgba(255,255,255,0.3); }
.gv_ctrl_btn.off .icon-cam { background: #a0a0a0; }

@media screen and (max-width: 850px) {
  .gv_window { width: 100%; height: 70vh; top: auto; bottom: 0; left: 0; transform: none; border-radius: 12px 12px 0 0; }
  .gv_pip { width: 100px; height: 75px; }
  .gv_ctrl { gap: 16px; .gv_ctrl_btn i { width: 40px; height: 40px; font-size: 18px; } }
}
</style>
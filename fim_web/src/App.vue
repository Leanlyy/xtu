<script setup lang="ts">
import {useStore} from "@/stores";
import {groupCallManager} from "@/service/group_call_manager";
import {onMounted, onUnmounted, ref} from "vue";
import {ElMessage} from "element-plus";

const store = useStore()
store.loadToken()
store.loadTheme()
store.getSettingsInfo()
store.initChatWs()
store.initGroupWs()
if (store.isLogin) {
  groupCallManager.init(store.userInfo.userID, store.userInfo.nickname)
}

// 水印 + 截屏检测
const showWatermark = ref(true)
let hiddenTime = 0
let visibilityHandler: (() => void) | null = null
let keydownHandler: ((e: KeyboardEvent) => void) | null = null

onMounted(() => {
  visibilityHandler = () => {
    if (document.hidden) {
      hiddenTime = Date.now()
    } else {
      const duration = Date.now() - hiddenTime
      if (hiddenTime && duration < 2000 && duration > 0) {
        ElMessage.warning('检测到可疑切屏行为')
      }
      hiddenTime = 0
    }
  }
  document.addEventListener('visibilitychange', visibilityHandler)

  keydownHandler = (e: KeyboardEvent) => {
    if (e.key === 'PrintScreen') {
      e.preventDefault()
      ElMessage.warning('检测到截屏快捷键')
    }
  }
  document.addEventListener('keydown', keydownHandler)
})

onUnmounted(() => {
  if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler)
  if (keydownHandler) document.removeEventListener('keydown', keydownHandler)
})
</script>

<template>
  <div class="fim_body">
    <router-view/>
    <!-- 全局水印 -->
    <div v-if="showWatermark && store.isLogin" class="global_watermark">
      <div
        v-for="n in 60"
        :key="n"
        class="watermark_item"
        :style="{ top: `${Math.floor((n - 1) / 10) * 16}%`, left: `${((n - 1) % 10) * 10}%` }"
      >
        {{ store.userInfo.nickname }} {{ store.userInfo.userID }}
      </div>
    </div>
  </div>
</template>

<style>
.fim_body {
  width: 100%;
  height: 100vh;
  overflow-y: hidden;
  background-color: var(--bg);
  display: flex;
  justify-content: center;
  align-items: center;
}

.img_icon {
  display: block;
  margin: 40px auto 0;
  height: 200px;
  filter: grayscale(100%);
  opacity: 0.15;
}

.global_watermark {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 9999;
  overflow: hidden;
}
.watermark_item {
  position: absolute;
  font-size: 13px;
  color: rgba(0, 0, 0, 0.04);
  transform: rotate(-20deg);
  user-select: none;
  white-space: nowrap;
}
</style>

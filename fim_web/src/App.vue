<script setup lang="ts">
import {useStore} from "@/stores";
import {groupCallManager} from "@/service/group_call_manager";

const store = useStore()
store.loadToken()
store.loadTheme()
store.getSettingsInfo()
store.initChatWs()
store.initGroupWs()
if (store.isLogin) {
  groupCallManager.init(store.userInfo.userID, store.userInfo.nickname)
}
</script>

<template>
  <div class="fim_body">
    <router-view/>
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
</style>

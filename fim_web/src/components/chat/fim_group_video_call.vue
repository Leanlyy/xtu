<script setup lang="ts">
import { groupCallManager } from "@/service/group_call_manager"

interface Props {
  id: number
}
const props = defineProps<Props>()

function onClick() {
  groupCallManager.startCall(props.id)
}
</script>

<template>
  <i @click="onClick" title="群视频通话" class="iconfont icon-020-videocallingapp"></i>
</template>
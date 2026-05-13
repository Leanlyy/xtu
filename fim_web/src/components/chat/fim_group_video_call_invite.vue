<script setup lang="ts">
import { groupCallManager } from "@/service/group_call_manager"
import { useStore } from "@/stores"

const store = useStore()

function accept() {
  const call = groupCallManager.incomingCall.value
  if (call) {
    groupCallManager.joinCall(call.groupID, call.callID)
  }
}

function decline() {
  groupCallManager.declineCall()
}
</script>

<template>
  <el-dialog
    :model-value="!!groupCallManager.incomingCall.value"
    width="360px"
    :show-close="false"
    :close-on-click-modal="false"
    align-center
  >
    <div class="group_video_invite">
      <div class="caller_info">
        <div class="caller_name">{{ groupCallManager.incomingCall.value?.callerName || '未知用户' }}</div>
        <div class="caller_label">邀请您加入群视频通话</div>
      </div>
      <div class="invite_actions">
        <div class="action_btn decline" @click="decline">
          <span class="icon"><i class="iconfont icon-shipin"></i></span>
          <span>拒绝</span>
        </div>
        <div class="action_btn accept" @click="accept">
          <span class="icon"><i class="iconfont icon-shipin"></i></span>
          <span>接听</span>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<style scoped lang="scss">
.group_video_invite {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;

  .caller_info {
    text-align: center;
    margin-bottom: 30px;

    .caller_name {
      font-size: 20px;
      font-weight: 600;
      margin-bottom: 8px;
    }

    .caller_label {
      font-size: 14px;
      color: #888;
    }
  }

  .invite_actions {
    display: flex;
    gap: 40px;

    .action_btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;

      .icon {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: flex;
        justify-content: center;
        align-items: center;
        margin-bottom: 8px;

        i {
          font-size: 28px;
        }
      }

      span:last-child {
        font-size: 14px;
      }

      &.accept {
        .icon {
          background-color: #11c24f;
          color: white;
        }
      }

      &.decline {
        .icon {
          background-color: #d71345;
          color: white;
        }
      }
    }
  }
}
</style>
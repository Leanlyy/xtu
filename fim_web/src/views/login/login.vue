<script setup lang="ts">
import {useRoute} from "vue-router";
import {useStore} from "@/stores";
import {reactive, ref} from "vue";
import {authLoginApi, type authLoginRequest, authOpenLoginApi} from "@/api/auth_api";
import {ElMessage, type FormRules} from "element-plus";
import router from "@/router";

const route = useRoute()
const store = useStore()
const form = reactive<authLoginRequest>({
  userName: route.query.userID as string | "",
  password: "",
});

const rules = reactive<FormRules>({
  userName: [
    {required: true, message: '请输入用户名', trigger: 'blur'},
  ],
  password: [
    {required: true, message: '请输入密码', trigger: 'blur'},
  ]
})

const formRef = ref()


async function login() {
  let val = await formRef.value.validate()
  if (!val) {
    return
  }

  let res = await authLoginApi(form)
  if (res.code) {
    ElMessage.error(res.msg)
    return
  }
  // 拿到的是token，前端要对他进行解码
  ElMessage.success("登陆成功")
  store.setToken(res.data.token)
  // 重定向
  // 先拿redirect_url 如果有就跳转到这里去

  const redirectUrl = route.query.redirect_url
  if (redirectUrl) {
    router.push({
      path: redirectUrl as string,
    })
    return
  }


  router.push({
    name: "session_welcome",
  })
}
</script>

<template>
  <el-form ref="formRef" :model="form" :rules="rules">
    <el-form-item prop="userName">
      <el-input v-model="form.userName" placeholder="用户名">
        <template #prefix>
          <i class="iconfont icon-yonghuming"></i>
        </template>
      </el-input>
    </el-form-item>
    <el-form-item prop="password" class="item_password">
      <el-input v-model="form.password" type="password" placeholder="密码">
        <template #prefix>
          <i class="iconfont icon-mima"></i>
        </template>
      </el-input>
    </el-form-item>
    <el-form-item class="item_action xxjfgdfgg">
      <el-checkbox>记住密码</el-checkbox>
      <router-link :to="{name: 'register'}">申请账号</router-link>
    </el-form-item>
    <el-form-item class="item_btn">
      <el-button style="width: 100%" @click="login" type="primary">登陆</el-button>
    </el-form-item>
  </el-form>
</template>

<style lang="scss">
.xxjfgdfgg{
  .el-form-item__content{
    display: flex;
    justify-content: space-between;
  }

}
</style>
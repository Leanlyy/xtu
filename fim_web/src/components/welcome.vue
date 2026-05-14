<script setup lang="ts">

</script>

<template>
  <div class="fim_welcome">
    <h1>欢迎使用 TomTato</h1>
    <div class="abstract">
      <p>
        TomTato是一款基于vue3+go-zero的前后端微服务项目
      </p>
      <p>
        构建基于Go语言的即时通讯系统，采用微服务架构、WebRTC通信、PostgreSQL数据库、Redis缓存以及go-zero框架，提供一个高效、稳定、可扩展的即时通讯平台。
      </p>
    </div>

    <img class="img_icon" src="../assets/img/2.svg" alt="">
  </div>
</template>

<style lang="scss">
.fim_welcome {
  padding: 80px 20px;
  position: relative;

  h1 {
    font-size: 28px;
    font-weight: 700;
    color: var(--active);
    font-family: "AlimamaFangYuanTiVF";
  }

  .abstract {
    margin-top: 20px;
  }

  p, li {
    color: var(--text_color);
    line-height: 1.5rem;
    font-size: 14px;
  }

  .img_icon {
    display: block;
    margin: 40px auto 0;
  }

}
</style>
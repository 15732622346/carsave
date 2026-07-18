<template>
  <div class="donate-view">
    <h1>支持我们</h1>
    <p>目前这个项目的运维、升级、迭代都是在靠个人用爱发电。</p>
    <p>如果这个小工具帮助到了您，不妨请作者吃一顿"拼好饭"！</p>
    <p>您的每一份支持，都是项目前进的动力，感谢您的慷慨！</p>

    <div class="qr-code-container">
      <img src="@/assets/payment_qr_code.jpg" alt="微信收款二维码" />
      <p>(请用微信扫描上方二维码)</p>
    </div>

    <div class="notes">
      <p><strong>温馨提示：</strong></p>
      <ul>
        <li>请自定义转账金额，量力而行。</li>
        <li>您的支持纯属自愿，感谢您的善意。</li>
      </ul>
    </div>

    <button @click="goBack" class="back-button">返回</button>
  </div>
</template>

<script>
export default {
  name: "DonateView",
  methods: {
    goBack() {
      //  this.$router.go(-1); // Go back to the previous page
      // Or navigate to a specific known page, e.g., the main "My" page if its route is known
      // For now, let's assume a general back navigation.
      // If integrated into a tab bar, this button might not even be necessary
      // or could navigate to the home page.
      if (this.$router) {
        this.$router.go(-1);
      } else {
        // Fallback for environments where $router might not be immediately available
        // or if this component is used outside of a Vue Router context (unlikely here).
        console.warn("Vue Router not available for goBack().");
      }
    },
  },
};
</script>

<style scoped>
.donate-view {
  padding: 20px;
  text-align: center;
  font-family: Arial, sans-serif;
  max-width: 600px;
  margin: 0 auto;
  color: #333;
}

.donate-view h1 {
  color: #4caf50;
  margin-bottom: 20px;
}

.donate-view p {
  line-height: 1.6;
  margin-bottom: 10px;
}

.qr-code-container {
  margin: 30px 0;
  padding: 20px;
  border: 1px solid #eee;
  border-radius: 8px;
  display: inline-block;
  background-color: #f9f9f9;
}

.qr-code-container img {
  display: block;
  margin: 0 auto 10px auto;
  border: 1px solid #ddd;
  max-width: 250px;
  height: auto;
}

.notes {
  margin-top: 30px;
  text-align: left;
  background-color: #f0f0f0;
  padding: 15px;
  border-radius: 8px;
  font-size: 0.9em;
}

.notes ul {
  list-style-type: disc;
  padding-left: 20px;
}

.notes li {
  margin-bottom: 5px;
}

.back-button {
  margin-top: 30px;
  padding: 10px 20px;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1em;
}

.back-button:hover {
  background-color: #45a049;
}
</style>

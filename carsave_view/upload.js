const ci = require('miniprogram-ci');

(async () => {
  try {
    const project = new ci.Project({
      appid: 'wx68ad034bd0311f8b', // 你的AppID
      type: 'miniProgram',
      projectPath: './miniprogram', // 小程序源码目录
      privateKeyPath: './private.wx68ad034bd0311f8b.key', // 密钥文件路径
    });
    const result = await ci.upload({
      project,
      version: '1.0.0', // 版本号
      desc: '自动上传', // 备注
      setting: {},
      onProgressUpdate: console.log,
    });
    console.log('上传成功', result);
  } catch (err) {
    console.error('上传失败', err);
    if (err && err.stack) {
      console.error('详细错误堆栈：', err.stack);
    }
    process.exit(1);
  }
})(); 
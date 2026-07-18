module.exports = {
  origin: "https://test.miniprogram.com",
  entry: "/",
  router: {
    index: [
      {
        regexp: "^\\/(?:\\/)?$",
        options: "i",
      },
    ],
  },
  generate: {
    worker: "common/workers",
  },
  runtime: {
    subpackagesMap: {},
    tabBarMap: {},
    usingComponents: {},
  },
  pages: {
    index: {
      share: true,
      windowScroll: false,
      backgroundColor: "#F7F7F7",
      rem: false,
    },
  },
  redirect: {
    notFound: "app",
    accessDenied: "app",
  },
  optimization: {
    domSubTreeLevel: 10,
    elementMultiplexing: true,
    textMultiplexing: true,
    commentMultiplexing: true,
    domExtendMultiplexing: true,
    styleValueReduce: 5000,
    attrValueReduce: 5000,
  },
};

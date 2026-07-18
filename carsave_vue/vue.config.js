// const moduleAlias = require('module-alias'); // Removed
// const path = require("path"); // path is still used by resolve function below, so keep or re-declare if only instance

// // Register alias (Removed)
// moduleAlias.addAliases({
//   'vue-loader-v16/package.json': path.resolve(__dirname, 'node_modules/vue-loader/package.json'),
//   'vue-loader-v16': path.resolve(__dirname, 'node_modules/vue-loader'),
//   'vue-template-compiler': require.resolve('@vue/compiler-sfc')
// });
// moduleAlias(); // Removed

// const fs = require("fs"); // Commented out as fs is no longer used
const path = require("path"); // Ensured path is declared if it was only for module-alias before
// const { VueLoaderPlugin } = require("vue-loader"); // Removed unused import

// Define the custom Webpack plugin
class MyDetailedErrorPlugin {
  apply(compiler) {
    compiler.hooks.done.tap("MyDetailedErrorPlugin", (stats) => {
      if (stats.hasErrors()) {
        console.error("---- DETAILED WEBPACK COMPILATION ERRORS ----");
        stats.compilation.errors.forEach((err) => {
          console.error("Error Message:", err.message);
          if (err.error) {
            // Actual error object
            console.error("Error Details:", err.error);
            if (err.error.stack) console.error("Stack:", err.error.stack);
          } else if (err.stack) {
            // If the err object itself has a stack
            console.error("Stack:", err.stack);
          }
        });
        console.error("--------------------------------------------");
      }
      if (stats.hasWarnings()) {
        console.warn("---- DETAILED WEBPACK COMPILATION WARNINGS ----");
        stats.compilation.warnings.forEach((warn) => {
          console.warn("Warning Message:", warn.message);
          if (warn.warning) {
            // Actual warning object
            console.warn("Warning Details:", warn.warning);
            if (warn.warning.stack) console.warn("Stack:", warn.warning.stack);
          } else if (warn.stack) {
            // If the warn object itself has a stack
            console.warn("Stack:", warn.stack);
          }
        });
        console.warn("---------------------------------------------");
      }
    });
  }
}

// const webpack = require('webpack') // Required for Kbone plugin - Commented out as unused

// Helper function to resolve directory paths
function resolve(dir) {
  return path.join(__dirname, dir);
}

module.exports = {
  pages: {
    index: {
      entry: "src/main.js", // Standard web entry
      template: "public/index.html",
      filename: "index.html",
    },
  },

  publicPath: "./",
  outputDir: "dist", // Standard web output directory
  assetsDir: "static",

  // transpileDependencies: true, // Keep or remove based on your project needs

  devServer: {
    port: 8080, // You can change this port
    proxy: {
      "/api": {
        target: "http://localhost:3005", // Backend server now on 3005 for development
        changeOrigin: true,
        // pathRewrite: { '^/api': '' } // REMOVE or change this line
        // No pathRewrite needed if the backend also expects /api prefix
      },
    },
  },

  // Kbone 插件配置 (REMOVED)
  // pluginOptions: {
  //   kbone: {
  //     entry: "src/main.mp.js",
  //     setting: {
  //     },
  //     outputDir: "dist",
  //     mpBuild: {
  //       autoBuildNpm: "yarn",
  //       projectConfig: {
  //         appid: "carsave",
  //         projectname: "carsave",
  //       },
  //     },
  //   },
  // },

  configureWebpack: {
    resolve: {
      alias: {
        "@": resolve("src"),
      },
    },
  },

  chainWebpack: (config) => {
    // ------------- BEGIN: 调试代码块 ------------- (Commented out entire debug block)
    // console.log("[DEBUG] Entering chainWebpack. CWD:", process.cwd());
    // try {
    //   // We keep this block to see what require.resolve gives inside chainWebpack context
    //   const vueBundlePath = require.resolve(
    //     "vue/dist/vue.runtime.esm-bundler.js",
    //   );
    //   // console.log(
    //   //   "[DEBUG] vue.runtime.esm-bundler.js resolved by require.resolve in chainWebpack to:",
    //   //   vueBundlePath,
    //   // );
    //   // const stats = fs.statSync(vueBundlePath); // Commented out as stats is only used in a commented log
    //   // console.log(
    //   //   "[DEBUG] fs.statSync for vue.runtime.esm-bundler.js successful. Is file:",
    //   //   stats.isFile(),
    //   // );
    // } catch (e) {
    //   // console.error(
    //   //   "[DEBUG] Error during fs.statSync for vue.runtime.esm-bundler.js in chainWebpack:",
    //   //   e,
    //   // );
    // }
    // ------------- END: 调试代码块 -------------

    config.resolve.alias
      .set("@", resolve("src"))
      .set("vue$", "vue/dist/vue.runtime.esm-bundler.js");

    // // 确保 VueLoaderPlugin 存在 (暂时移除，让 Vue CLI 和 Kbone 处理)
    // // config.plugin('vue-loader-plugin')  // Removed as Vue CLI handles this
    // //  .use(VueLoaderPlugin); // Removed as Vue CLI handles this

    // Removed MP_ENV specific block
    // if (process.env.MP_ENV === 'miniprogram') {
    //   if (config.module.rules.has('eslint')) {
    //     console.log("[DEBUG] Miniprogram build: Removing 'eslint' rule.");
    //     config.module.rules.delete('eslint');
    //   }
    // }

    // Add any web-specific chaining configurations here if needed
    // For example, if you need to modify loaders or plugins for web build
  },

  productionSourceMap: false, // Or false if you prefer not to have them for production web builds
  css: {
    extract: process.env.NODE_ENV === "production", // Standard CSS extraction for production
  },
};

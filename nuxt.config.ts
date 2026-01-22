// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['vuetify-nuxt-module'],
  plugins: [
    '~/plugins/toast',
  ],
  // app: {
  //   head: {
  //     link: [
  //       {
  //         rel: 'preload',
  //         href: '/node_modules/@mdi/font/fonts/materialdesignicons-webfont.woff2',
  //         as: 'font',
  //         type: 'font/woff2',
  //         crossorigin: 'anonymous'
  //       }
  //     ]
  //   }
  // }
})
import { loadEnv, defineConfig } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  modules: [
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: [
          {
            // Registered as pp_grow_grow. Payments fail with a clear error until the GROW_* variables are set.
            resolve: "./src/modules/grow",
            id: "grow",
            options: {
              userId: process.env.GROW_USER_ID,
              pageCode: process.env.GROW_PAGE_CODE,
              apiUrl: process.env.GROW_API_URL,
              storefrontUrl: process.env.STOREFRONT_URL,
              backendUrl: process.env.BACKEND_URL,
            },
          },
        ],
      },
    },
  ],
})

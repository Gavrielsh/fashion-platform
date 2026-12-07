import { Metadata } from "next"

import LoginTemplate from "@modules/account/templates/login-template"

export const metadata: Metadata = {
  title: "התחברות",
  description: "התחברות לחשבון.",
}

export default function Login() {
  return <LoginTemplate />
}

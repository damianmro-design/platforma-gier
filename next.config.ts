import type { NextConfig } from "next";
if(process.env.VERCEL_ENV==="production" || (process.env.VERCEL_GIT_COMMIT_REF && process.env.VERCEL_GIT_COMMIT_REF!=="preview-referral-iphone-20261226")) throw new Error("Static referral UI preview only; never deploy to production");
const config:NextConfig={output:"export"};
export default config;

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Live catalog & orders (Aurèa dashboard)

Products, prices, stock, images and the content of the hero and Categories sections come from the separate **Aurèa dashboard** project (`../aurea-dashboard`), and checkout creates real orders there. Start it alongside this app:

```bash
cd ../aurea-dashboard && npm start
```

The dashboard's API URL defaults to `http://localhost:4000` in development and `https://admin.aureaaccessories.com` in production builds. Override it with `NEXT_PUBLIC_DASHBOARD_API_URL` in `.env.local`. The shop has no built-in catalog: if the dashboard isn't running, no products are shown and checkout shows an error.

### Meta Pixel

Set `NEXT_PUBLIC_FACEBOOK_PIXEL_ID` (the numeric pixel ID from Meta Events Manager) in `.env.local` and in the Vercel project's environment variables. Without it the pixel isn't loaded and every tracking call is a no-op. The loader is `src/components/analytics/MetaPixel.tsx` (PageView on every route); events are sent through `src/lib/fpixel.ts`:

| Event | Where | Value |
| --- | --- | --- |
| `ViewContent` | Product page (`components/product/ProductDetails.tsx`) | product price |
| `AddToCart` | `addToCart` / `addCustomToCart` in `context/ShopContext.tsx` | price × quantity |
| `InitiateCheckout` | "Proceed to checkout" in `components/cart/CartPage.tsx` | bag subtotal |
| `Purchase` | After the dashboard accepts the order, in `CartPage.tsx` | order total incl. shipping, `eventID` = `order-<id>` |

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

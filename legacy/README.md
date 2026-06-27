# TrueStock — Inventory & Authenticity Prototype

A static (no backend) prototype that tracks products and lets anyone verify a
product's authenticity by code. Data is stored in the browser via `localStorage`.

## Run

Just open `index.html` in a browser. No build step, no server needed.

(Optional, if you prefer a local server:)
```
python -m http.server 8000
```
then visit http://localhost:8000

## Pages

- **`index.html` — User page**
  - Verify a product by entering its authenticity code (`AUTH-XXXX-XXXX`).
  - Browse and search the product catalog.
- **`admin.html` — Admin page**
  - Password: `admin123` (prototype only).
  - Add, edit, delete products.
  - Auto-generate authenticity codes; flag items as authentic / not authentic.
  - Dashboard stats: product count, total units, inventory value, flagged items.

## How authenticity works

Each product has a unique authenticity code. Verification is a **simple code
lookup**: the user's code is matched against stored products.
- Match + authentic → ✅ genuine
- Match + flagged → ⚠️ exists but not authentic
- No match → ❌ likely counterfeit

## Files

```
index.html      user page (verify + browse)
admin.html      admin dashboard
css/styles.css  shared styling
js/store.js     localStorage data layer + authenticity logic
js/user.js      user page behavior
js/admin.js     admin page behavior
```

## Notes / next steps

This is a prototype. The admin "login" and authenticity check are client-side
only and not secure. For a real system you'd move data and verification to a
server, hash/sign codes, and track whether a code has already been claimed.

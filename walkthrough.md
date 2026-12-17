# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unchecked Database Fields & Ghost Keys | `firestore.rules` | 49 | Database rules checked required fields (`hasAll`) without rejecting extra unexpected fields (`hasOnly`) or mismatched document IDs across collections. | High | Fixed | Added strict `hasOnly(...)` field allowlists, ID matching (`data.id == docId`), length caps, and immutable key protections across all collections. |
| Client-Side Order Total & Coupon Trust | `firestore.rules` | 212 | Order documents did not verify discount math, active coupon eligibility, shipping fee alignment, or live item pricing against the catalog. | High | Fixed | Enforced order arithmetic checks, coupon/shipping/COD rules in `firestore.rules`, and recalculated prices/stock from the live catalog in `src/App.tsx`. |
| Unvalidated Local Storage State | `src/App.tsx` | 70 | Saved cart, wishlist, and deleted-product lists were parsed directly from browser storage without checking item types, prices, or bounds. | Medium | Fixed | Added `parseSafeCart` and `parseSafeStringArray` sanitizers plus live catalog price reconciliation so tampered browser storage cannot alter checkout values. |
| Unsafe External URL Handling | `src/lib/socialLinks.ts` | 4 | Configured Instagram and admin product URLs lacked protocol verification before being used in links or image sources. | Medium | Fixed | Added `isSafeHttpUrl` allowing only `http:` and `https:` schemes, applied in `getInstagramUrl`, `AdminDashboardPage.tsx`, and `firestore.rules`. |
| DOM Clearing Pattern | `src/components/AuthPanel.tsx` | 150 | Google Sign-In container reset used `innerHTML = ''` instead of DOM node APIs. | Low | Fixed | Replaced `innerHTML = ''` with `replaceChildren()` so zero raw HTML sink calls exist in application code. |
| Membership Price & Status Bypass Risk | `firestore.rules` | 269 | Membership enrollments did not check `pricePaid` against store settings or lock expired/cancelled memberships against profile updates. | High | Fixed | Verified `pricePaid` matches `settings/global` on creation, blocked non-owner activation, and restricted updates on expired or cancelled records. |
| Logged-Out Session State Leakage | `src/pages/MembershipPage.tsx` | 54 | Locally created membership confirmation state remained visible if a user signed out while on the membership page. | Medium | Fixed | Cleared local submission/error state on auth changes and gated active/pending membership displays behind an active signed-in `user`. |
| Silent Mutation Failures & React State Side Effects | `src/App.tsx` | 479 | Cart/wishlist state updaters triggered database writes and toasts inside React updater functions, and some admin mutations lacked error feedback. | Medium | Fixed | Moved side effects outside state updaters, added `toastTimerRef` cleanup, checked stock/sizes on updates and reorders, and wrapped admin actions in structured error handlers. |
| Form Validation Gaps | `src/pages/CheckoutPage.tsx` | 88 | Several form inputs relied only on HTML `required` attributes without trimmed content, email pattern, or phone digit checks. | Medium | Fixed | Added strict trimmed validation, email regex checks, minimum phone/pin checks, and field length caps across Checkout, Membership, Account, Contact, and Waitlist forms. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Admin Authorization | `firestore.rules` | `isAdmin()` requires a verified email token (`email_verified == true`) matching the verified owner account or `admins/{uid}` registry; customer self-registration is locked to `role == 'customer'`. |
| Customer PII Isolation | `firestore.rules` | User profiles, orders, memberships, newsletter lists, and contact inquiries restrict reads and lists strictly to the record owner or verified administrator. |
| Package Dependencies | `package.json` | Audited lockfile dependencies; zero runtime production vulnerabilities were found (4 moderate advisories exist only inside build-time `vite-plugin-pwa` tooling and are not shipped to visitors). |
| Security Rules Linting | `eslint.config.mjs` | Validated `firestore.rules` with `@firebase/eslint-plugin-security-rules` resulting in zero errors or warnings before deployment. |

---

## PoC Verification

### 1. Order Discount & Total Tampering Attempt

#### Summary
| Field | Value |
|---|---|
| Issue Type | Price & Total Manipulation |
| Impact | High |
| Affected File | `firestore.rules:212` and `src/App.tsx:702` |
| Test Scenario | A signed-in user alters local browser storage (`vv_cart_v1`) to set `price: 1` or submits a direct Firestore `create` request to `/orders/VV-ORD-TEST` with `subtotal: 1500, couponCode: "FAKE99", couponDiscount: 1499, total: 1`. |

#### How It Was Fixed
Checkout recalculates every item's unit price and stock directly from the live product catalog (`src/App.tsx`), while Firestore rules verify item shape, total arithmetic, shipping fee, membership discount cap, and coupon validity on the server side (`firestore.rules`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Tampered cart JSON loads from `localStorage` into `parseSafeCart` (`src/App.tsx:88`) | Malformed entries dropped; live catalog reconciliation (`src/App.tsx:244`) resets item price to ₹1,500 |
| 2 | If a direct API write submits `couponCode: "FAKE99"` with `couponDiscount: 1499` to `/orders/{orderId}` | Enters `match /orders/{orderId}` `allow create` rule (`firestore.rules:240`) |
| 3 | `isValidOrderCoupon(incoming())` (`firestore.rules:181`) checks whether `"FAKE99"` exists as an active coupon in `/coupons` | Rejects non-existent or inactive coupon codes and mismatched discount arithmetic |
| 4 | Final result | **Handled Safely (Write Rejected)** |

#### Conclusion
**Fix Verified** — Manipulated browser storage prices and forged coupon/order totals are overridden locally and rejected at the database boundary.

---

### 2. Unverified Admin Impersonation & Extra Field Injection

#### Summary
| Field | Value |
|---|---|
| Issue Type | Authorization & Schema Integrity |
| Impact | High |
| Affected File | `firestore.rules:41` and `firestore.rules:114` |
| Test Scenario | A user signs up with an unverified account or attempts to inject an arbitrary `role: "admin"` field or oversized metadata fields into `/users/{uid}` or `/products/{productId}`. |

#### How It Was Fixed
`isAdmin()` enforces `request.auth.token.email_verified == true` (`firestore.rules:15`), `users` creation forces `incoming().role == 'customer'`, and every collection enforces `hasOnly(...)` field allowlists plus immutable ownership checks on update.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User update request targets `/users/{uid}` modifying `role` to `'admin'` or adding an unknown property | Reaches `match /users/{userId}` `allow update` (`firestore.rules:140`) |
| 2 | `isValidUserProfile` checks `data.keys().hasOnly([...])` | Unknown keys are immediately denied |
| 3 | Non-admin branch enforces `incoming().role == existing().role` and `affectedKeys().hasOnly([...])` | Role escalation and identity field modifications are denied |
| 4 | Final result | **Handled Safely (Privilege Escalation Blocked)** |

#### Conclusion
**Fix Verified** — Unverified sessions and customer accounts cannot elevate privileges or inject unapproved fields into database records.

---

### 3. Unsafe Protocol Injection in Storefront Links & Product Media

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL Handling |
| Impact | Medium |
| Affected File | `src/lib/socialLinks.ts:4`, `src/pages/AdminDashboardPage.tsx:266`, and `firestore.rules:100` |
| Test Scenario | Setting `instagramUrl` or a product image URL to `javascript:alert(1)` in settings or browser storage. |

#### How It Was Fixed
`isSafeHttpUrl` parses URLs via the standard `URL` constructor and accepts only `http:` or `https:` protocols before rendering links (`getInstagramUrl`) or storing cart/admin URLs; `firestore.rules` also requires `instagramUrl.matches('^https?://.*')` when saving settings.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | URL `javascript:alert(1)` is passed to `getInstagramUrl()` (`src/lib/socialLinks.ts:14`) or product/settings form | `isSafeHttpUrl` inspects `parsed.protocol` |
| 2 | `parsed.protocol` evaluates to `'javascript:'` (not `https:` or `http:`) | Rejected by `isSafeHttpUrl`; social link falls back to official Instagram URL and admin form blocks save |
| 3 | If sent directly to `/settings/global` | Blocked by `data.instagramUrl.matches('^https?://.*')` (`firestore.rules:100`) |
| 4 | Final result | **Handled Safely (Non-HTTP Schemes Blocked)** |

#### Conclusion
**Fix Verified** — Scriptable URL schemes cannot be rendered in storefront links or persisted into site settings.

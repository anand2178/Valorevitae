import { useState } from 'react';
import { Crown, Heart, LogOut, Package, ShieldCheck, User as UserIcon } from 'lucide-react';
import { User } from 'firebase/auth';
import { daysRemaining, formatINR, formatPaymentMethod } from '../data/seed';
import { AppRoute, Membership, Order, Product, SiteSettings } from '../types';
import { MembershipCard } from '../components/MembershipCard';
import { AuthPanel } from '../components/AuthPanel';

interface AccountPageProps {
  user: User | null;
  orders: Order[];
  memberships: Membership[];
  products: Product[];
  wishlist: string[];
  settings: SiteSettings;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onToggleWhatsappConsent: (membership: Membership) => Promise<void>;
  onViewProduct: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
}

export function AccountPage({
  user,
  orders,
  memberships,
  products,
  wishlist,
  settings,
  isAdmin,
  onSignIn,
  onSignOut,
  onCancelOrder,
  onToggleWhatsappConsent,
  onViewProduct,
  onNavigate,
}: AccountPageProps) {
  const [tab, setTab] = useState<'membership' | 'orders' | 'wishlist'>('membership');

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 lg:py-20 text-center">
        <UserIcon className="mx-auto h-10 w-10 text-[#A6844B] mb-4" />
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B]">
          Client Portal
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">
          Your VALOREVITAE Account
        </h1>
        <p className="mt-3 text-sm text-[#292929]/75 leading-relaxed">
          Sign in with Google, Apple, or Email &amp; Password to access your order history, wishlist, and digital VALOREVITAE Privilege Membership card.
        </p>
        <div className="mt-8 border border-[#111111]/15 bg-[#ECE6DA]/45 p-6 sm:p-8">
          <AuthPanel />
        </div>
      </div>
    );
  }

  const latestMembership = memberships[0] || null;
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8 min-h-[70vh]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/15 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B]">
            Welcome Back
          </p>
          <h1 className="mt-1 font-editorial text-4xl font-medium">
            {user.displayName || user.email}
          </h1>
          <p className="text-xs text-[#292929]/65 mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-2 border border-[#C5A46D] bg-[#111111] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#C5A46D] hover:bg-[#292929] cursor-pointer luxury-transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Dashboard
            </button>
          )}
          <button
            onClick={onSignOut}
            className="inline-flex items-center gap-2 border border-[#111111]/25 px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#111111] hover:border-[#111111] cursor-pointer luxury-transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#111111]/12 mt-6 mb-8 overflow-x-auto no-scrollbar">
        {[
          { id: 'membership', label: 'My Privilege Membership', icon: Crown },
          { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { id: 'wishlist', label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-5 py-3 text-xs uppercase tracking-[0.16em] whitespace-nowrap cursor-pointer luxury-transition ${
                tab === item.id
                  ? 'border-b-2 border-[#111111] text-[#111111] font-semibold'
                  : 'text-[#292929]/65 hover:text-[#111111]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Membership Tab */}
      {tab === 'membership' && (
        <section className="space-y-8">
          <h2 className="font-editorial text-3xl font-medium">
            My VALOREVITAE Membership
          </h2>

          {!latestMembership ? (
            <div className="border border-[#C5A46D]/40 bg-[#111111] text-[#F6F2EA] p-8 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="max-w-lg space-y-3">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#C5A46D]">
                  Private Club Invitation
                </p>
                <h3 className="font-editorial text-3xl font-medium">
                  Unlock {settings.membershipDiscountPercent}% Off &amp; Free Delivery
                </h3>
                <p className="text-sm text-[#F6F2EA]/75 leading-relaxed">
                  Join the VALOREVITAE Privilege Membership for ₹{settings.membershipPrice} for {settings.membershipDurationMonths} months.
                </p>
                <button
                  onClick={() => onNavigate('membership')}
                  className="mt-2 bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Join Now
                </button>
              </div>
              <MembershipCard
                membership={{
                  customerName: user.displayName || 'MEMBER',
                  membershipId: 'VV-PRIV-PREVIEW',
                  status: 'preview',
                }}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
              <div className="lg:col-span-6">
                <MembershipCard membership={latestMembership} showActions />
              </div>
              <div className="lg:col-span-6 border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 sm:p-8 space-y-4 text-sm">
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Membership ID</span>
                  <span className="font-semibold tabular-nums">{latestMembership.membershipId}</span>
                </div>
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Status</span>
                  <span className="uppercase tracking-[0.14em] text-[#A6844B] font-semibold">
                    {latestMembership.status}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Payment Status</span>
                  <span className="uppercase tracking-[0.12em]">
                    {latestMembership.paymentStatus}
                    {latestMembership.paymentMethod
                      ? ` · ${formatPaymentMethod(latestMembership.paymentMethod)}`
                      : ''}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Days Remaining</span>
                  <span className="tabular-nums font-medium">
                    {latestMembership.status === 'active'
                      ? `${daysRemaining(latestMembership.expiresAt)} days`
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <div>
                    <p className="font-medium">WhatsApp Updates</p>
                    <p className="text-xs text-[#292929]/65">{latestMembership.whatsappNumber}</p>
                  </div>
                  <button
                    onClick={() => onToggleWhatsappConsent(latestMembership)}
                    className="border border-[#111111] px-4 py-1.5 text-[11px] uppercase tracking-[0.14em] hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                  >
                    {latestMembership.whatsappConsent ? 'Opt Out' : 'Opt In'}
                  </button>
                </div>

                {latestMembership.status === 'expired' && (
                  <button
                    onClick={() => onNavigate('membership')}
                    className="w-full mt-3 bg-[#111111] py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] cursor-pointer"
                  >
                    Renew Membership · ₹{settings.membershipPrice}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <section className="space-y-4">
          {orders.length === 0 ? (
            <div className="py-12 text-center border border-[#111111]/12 bg-[#ECE6DA]/40">
              <p className="font-editorial text-2xl">No orders yet</p>
              <button
                onClick={() => onNavigate('men')}
                className="mt-4 bg-[#111111] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="border border-[#111111]/15 bg-white/60 p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111111]/10 pb-3">
                  <div>
                    <p className="font-medium tabular-nums">{order.id}</p>
                    <p className="text-xs text-[#292929]/65">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs uppercase tracking-[0.14em]">
                    <span className="text-[#292929]/75">
                      {formatPaymentMethod(order.paymentMethod)} · {order.paymentStatus}
                    </span>
                    <span className="text-[#A6844B] font-semibold">{order.orderStatus}</span>
                  </div>
                </div>

                <div className="divide-y divide-[#111111]/5">
                  {order.items.map((item) => (
                    <div
                      key={`${order.id}-${item.productId}-${item.size}`}
                      className="py-2 flex items-center justify-between gap-4 text-sm"
                    >
                      <span>
                        {item.name} — Size {item.size} × {item.quantity}
                      </span>
                      <span className="tabular-nums">{formatINR(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/10 pt-3">
                  <span className="font-semibold tabular-nums">
                    Total: {formatINR(order.total)}
                  </span>
                  {['placed', 'confirmed'].includes(order.orderStatus) && (
                    <button
                      onClick={() => onCancelOrder(order.id)}
                      className="text-xs uppercase tracking-[0.14em] text-red-700 hover:underline cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Wishlist Tab */}
      {tab === 'wishlist' && (
        <section>
          {wishlistedProducts.length === 0 ? (
            <div className="py-12 text-center border border-[#111111]/12 bg-[#ECE6DA]/40">
              <p className="font-editorial text-2xl">Your wishlist is empty</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistedProducts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onViewProduct(p)}
                  className="text-left group cursor-pointer"
                >
                  <div className="aspect-[3/4] overflow-hidden bg-[#ECE6DA]">
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                  <p className="mt-2 font-editorial text-xl">{p.name}</p>
                  <p className="text-sm tabular-nums">{formatINR(p.price)}</p>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Clock, Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seed';
import { SiteSettings } from '../types';
import { getInstagramUrl } from '../lib/socialLinks';

export function AboutPage({ settings }: { settings: SiteSettings }) {
  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');
  const cleanPhone = settings.supportPhone.replace(/[^\d+]/g, '');

  return (
    <div className="mx-auto max-w-4xl px-6 py-16 lg:px-8 space-y-14">
      <div className="text-center space-y-4">
        <img
          src={BRAND_LOGO_URL}
          alt="VALOREVITAE Official Crest"
          width={192}
          height={164}
          decoding="async"
          referrerPolicy="no-referrer"
          className="mx-auto h-24 w-auto object-contain bg-[#111111]"
        />
        <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
          The House of VALOREVITAE
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">
          Our Story
        </h1>
        <p className="text-sm sm:text-base text-[#292929]/80 max-w-2xl mx-auto leading-relaxed">
          Elevate Your Presence. Define Your Value.
        </p>
      </div>

      {/* Our Story */}
      <section className="space-y-4 border-t border-[#111111]/12 pt-10">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          01 · Heritage
        </p>
        <h2 className="font-editorial text-3xl font-medium text-[#111111]">
          Our Story
        </h2>
        <div className="space-y-4 text-sm sm:text-base text-[#292929]/85 leading-relaxed">
          <p>
            Conceived for men and women who value quiet distinction over fleeting trends, VALOREVITAE crafts architectural garments uniting rich natural tones, structured tailoring, and enduring comfort.
          </p>
          <p>
            Whether worn inside a boardroom, across a heritage courtyard, or into an evening gathering, every silhouette is designed to speak before you do.
          </p>
        </div>
      </section>

      {/* Our Craft and Fabrics */}
      <section className="space-y-4 border-t border-[#111111]/12 pt-10">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          02 · Craftsmanship
        </p>
        <h2 className="font-editorial text-3xl font-medium text-[#111111]">
          Our Craft &amp; Fabrics
        </h2>
        <div className="space-y-4 text-sm sm:text-base text-[#292929]/85 leading-relaxed">
          <p>
            Our collection brings together breathable cotton-linen shirts, limited-release evening shirting, and hand-embroidered heritage denim across composed palettes of terracotta, forest emerald, slate indigo, crimson ivory, espresso, and obsidian—finished with the woven VALOREVITAE crest.
          </p>
          <p>
            Each piece is cut in disciplined batches so we can inspect weave density, seam strength, drape, and finishing before dispatch.
          </p>
        </div>
      </section>

      {/* Our Promise */}
      <section className="space-y-4 border border-[#111111]/15 bg-[#ECE6DA]/60 p-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          03 · Commitment
        </p>
        <h2 className="font-editorial text-3xl font-medium text-[#111111]">
          Our Promise
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 text-sm text-[#292929]/85">
          <div>
            <p className="font-medium text-[#111111] mb-1">
              {settings.exchangeDays}-Day Exchange
            </p>
            <p className="leading-relaxed">
              Effortless size exchanges so your garment fits the way tailored clothing should.
            </p>
          </div>
          <div>
            <p className="font-medium text-[#111111] mb-1">
              Pan-India Dispatch
            </p>
            <p className="leading-relaxed">
              Carefully packed orders delivered in {settings.deliveryDaysRange} business days across India.
            </p>
          </div>
          <div>
            <p className="font-medium text-[#111111] mb-1">
              Personal Client Care
            </p>
            <p className="leading-relaxed">
              Direct WhatsApp and phone styling help—never automated scripts.
            </p>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="space-y-5 border-t border-[#111111]/12 pt-10">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          04 · Reach Us
        </p>
        <h2 className="font-editorial text-3xl font-medium text-[#111111]">
          Contact
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#292929]/85">
          {cleanWa && (
            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                'Hi VALOREVITAE, I would like to connect with the House.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 border border-[#111111]/15 bg-[#ECE6DA]/60 px-4 py-3 hover:border-[#111111] luxury-transition"
            >
              <MessageCircle className="h-4 w-4 text-[#6E5221] shrink-0" />
              <span>WhatsApp: {settings.whatsappNumber}</span>
            </a>
          )}
          {cleanPhone && (
            <a
              href={`tel:${cleanPhone}`}
              className="flex items-center gap-3 border border-[#111111]/15 bg-[#ECE6DA]/60 px-4 py-3 hover:border-[#111111] luxury-transition"
            >
              <Phone className="h-4 w-4 text-[#6E5221] shrink-0" />
              <span>Phone: {settings.supportPhone}</span>
            </a>
          )}
          {settings.businessEmail && (
            <a
              href={`mailto:${settings.businessEmail}`}
              className="flex items-center gap-3 border border-[#111111]/15 bg-[#ECE6DA]/60 px-4 py-3 hover:border-[#111111] luxury-transition"
            >
              <Mail className="h-4 w-4 text-[#6E5221] shrink-0" />
              <span>Email: {settings.businessEmail}</span>
            </a>
          )}
          <a
            href={getInstagramUrl(settings.instagramUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 border border-[#111111]/15 bg-[#ECE6DA]/60 px-4 py-3 hover:border-[#111111] luxury-transition"
          >
            <Instagram className="h-4 w-4 text-[#6E5221] shrink-0" />
            <span>Instagram · Official Profile</span>
          </a>
        </div>
        <p className="text-xs text-[#292929]/75 flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#6E5221]" />
          Service Hours: {settings.serviceHours}
        </p>
      </section>
    </div>
  );
}


interface ContactPageProps {
  settings: SiteSettings;
  onSubmitInquiry: (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
  }) => Promise<void>;
}

export function ContactPage({ settings, onSubmitInquiry }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');
  const cleanPhone = settings.supportPhone.replace(/[^\d+]/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanMessage) {
      setErrorMsg('Please enter your name, a valid email address, and your message.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    try {
      await onSubmitInquiry({
        name: cleanName.slice(0, 120),
        email: cleanEmail.slice(0, 200),
        phone: phone.trim().slice(0, 30),
        message: cleanMessage.slice(0, 2000),
      });
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setStatus('sent');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message right now. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8">
      <div className="border-b border-[#111111]/15 pb-8 mb-12">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          Customer Support
        </p>
        <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6 text-sm">
          <div className="flex items-start gap-3">
            <MessageCircle className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">WhatsApp Support</p>
              {cleanWa ? (
                <a
                  href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                    'Hello VALOREVITAE, I would like to know more about your collection.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#292929]/75 hover:text-[#6E5221] underline"
                >
                  {settings.whatsappNumber}
                </a>
              ) : (
                <p className="text-[#292929]/75">Not configured yet — update in Admin Settings.</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Phone Support</p>
              {cleanPhone ? (
                <a href={`tel:${cleanPhone}`} className="text-[#292929]/80 hover:text-[#6E5221] underline">
                  {settings.supportPhone}
                </a>
              ) : (
                <p className="text-[#292929]/75">Not configured yet — update in Admin Settings.</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Business Email</p>
              {settings.businessEmail ? (
                <a
                  href={`mailto:${settings.businessEmail}`}
                  className="text-[#292929]/80 hover:text-[#6E5221]"
                >
                  {settings.businessEmail}
                </a>
              ) : (
                <p className="text-[#292929]/75">Not configured yet — update in Admin Settings.</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Instagram className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Instagram</p>
              <a
                href={getInstagramUrl(settings.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#292929]/80 hover:text-[#6E5221] underline"
              >
                Visit Official Profile
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Customer Service Hours</p>
              <p className="text-[#292929]/80">{settings.serviceHours}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              aria-label="Full Name"
              placeholder="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-[#111111]/20 bg-[#ECE6DA]/70 px-4 py-3 text-sm focus:outline-none focus:border-[#C5A46D]"
            />
            <input
              required
              aria-label="Email Address"
              type="email"
              placeholder="Email Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border border-[#111111]/20 bg-[#ECE6DA]/70 px-4 py-3 text-sm focus:outline-none focus:border-[#C5A46D]"
            />
          </div>
          <input
            aria-label="Phone or WhatsApp (Optional)"
            type="tel"
            placeholder="Phone / WhatsApp (Optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full border border-[#111111]/20 bg-[#ECE6DA]/70 px-4 py-3 text-sm focus:outline-none focus:border-[#C5A46D]"
          />
          <textarea
            required
            aria-label="Your message"
            rows={5}
            placeholder="How can our support team assist you? *"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full border border-[#111111]/20 bg-[#ECE6DA]/70 px-4 py-3 text-sm focus:outline-none focus:border-[#C5A46D]"
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="bg-white px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-[#111111] hover:bg-[#C5A46D] disabled:opacity-60 cursor-pointer luxury-transition"
          >
            {status === 'sending' ? 'Sending...' : 'Send Inquiry'}
          </button>
          {status === 'sent' && (
            <p className="text-xs text-[#292929]">Your message has been received. Our team will respond shortly.</p>
          )}
          {status === 'error' && (
            <p className="text-xs text-red-700">
              {errorMsg || 'Unable to send message right now. Please try again.'}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export function PolicyPage({
  title,
  kicker,
  notice,
  items,
}: {
  title: string;
  kicker: string;
  notice?: string;
  items: { heading: string; body: string }[];
}) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16 lg:px-8 space-y-8">
      <div className="border-b border-[#111111]/15 pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">{kicker}</p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">{title}</h1>
      </div>
      {notice && (
        <div className="border border-[#C5A46D]/40 bg-[#ECE6DA]/80 px-5 py-4 text-xs leading-relaxed text-[#111111]">
          {notice}
        </div>
      )}
      <div className="space-y-6">
        {items.map((item) => (
          <div key={item.heading} className="space-y-2">
            <h2 className="font-editorial text-2xl font-medium">{item.heading}</h2>
            <p className="text-sm text-[#292929]/85 leading-relaxed whitespace-pre-line">{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

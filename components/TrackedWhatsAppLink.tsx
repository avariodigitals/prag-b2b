'use client';

interface Props {
  href: string;
  children: React.ReactNode;
  className?: string;
  leadName?: string;
  leadCategory?: string;
}

/** Adds stable link labels; the global tracking loader records WhatsApp contact clicks separately from leads. */
export default function TrackedWhatsAppLink({
  href,
  children,
  className,
  leadName = 'WhatsApp CTA',
  leadCategory = 'WhatsApp',
}: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      data-marketing-link-name={leadName}
      data-marketing-link-category={leadCategory}
    >
      {children}
    </a>
  );
}

'use client';

import NextLink from 'next/link';
import { usePathname, useRouter, useParams } from 'next/navigation';

export function Link({ to, ...props }) {
  return <NextLink href={to} {...props} />;
}

export function NavLink({ to, end = false, className, ...props }) {
  const pathname = usePathname();
  const active = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
  const resolvedClassName = typeof className === 'function'
    ? className({ isActive: active })
    : className;
  return <NextLink href={to} className={resolvedClassName} {...props} />;
}

export function useLocation() {
  return { pathname: usePathname() };
}

export function useNavigate() {
  const router = useRouter();
  return (href, options = {}) => options.replace ? router.replace(href) : router.push(href);
}

export { useParams };

export type NavLink = {
  num: string;
  name: string;
  href: string;
  children?: { name: string; href: string }[];
};

/* Studio Hub (/studio-hub) and the unannounced divisions (/lighting,
   /resolution) are intentionally absent. Routes stay live, navigation
   stays quiet until launch. */
export const navLinks: NavLink[] = [
  { num: "01", name: "Company", href: "/" },
  {
    num: "02",
    name: "Color Science",
    href: "/color-science",
    children: [
      { name: "Chroma", href: "/chroma" },
      { name: "Chroma Demo", href: "/demo" },
      { name: "Pricing", href: "/pricing" },
      { name: "Chroma Community", href: "/chroma/community" },
      { name: "Chroma Plus", href: "/chroma/plus" },
    ],
  },
  { num: "03", name: "News", href: "/news" },
  { num: "04", name: "Blog", href: "/blog" },
  { num: "05", name: "Support", href: "/support" },
];

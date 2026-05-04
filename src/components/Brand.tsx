export const NINA_LOGO_URL =
  "https://cdn.shopify.com/s/files/1/0711/0259/5285/files/image_53.png?v=1774554680";

interface Props {
  size?: "sm" | "md";
  tag?: string | null;
}

export default function Brand({ size = "md", tag }: Props) {
  const cls =
    size === "sm" ? "brand brand--sm" : "brand";
  return (
    <div className={cls}>
      <img
        src={NINA_LOGO_URL}
        alt="NINA"
        className="brand-logo"
        loading="eager"
        decoding="async"
      />
      {tag !== null && <span className="brand-tag">{tag ?? "Feria · Ruleta de premios"}</span>}
    </div>
  );
}

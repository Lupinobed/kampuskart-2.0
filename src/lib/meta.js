export const updateMetaTags = ({ title, description, ogImage, ogUrl }) => {
  // Update document title
  if (title) {
    document.title = title;
  }

  // Update meta description
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription && description) {
    metaDescription.setAttribute('content', description);
  }

  // Update Open Graph tags
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle && title) {
    ogTitle.setAttribute('content', title);
  }

  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc && description) {
    ogDesc.setAttribute('content', description);
  }

  const ogUrlTag = document.querySelector('meta[property="og:url"]');
  if (ogUrlTag && ogUrl) {
    ogUrlTag.setAttribute('content', ogUrl);
  }

  const ogImageTag = document.querySelector('meta[property="og:image"]');
  if (ogImageTag && ogImage) {
    ogImageTag.setAttribute('content', ogImage);
  }

  // Update Twitter Card tags
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle && title) {
    twitterTitle.setAttribute('content', title);
  }

  const twitterDesc = document.querySelector('meta[name="twitter:description"]');
  if (twitterDesc && description) {
    twitterDesc.setAttribute('content', description);
  }

  const twitterImage = document.querySelector('meta[name="twitter:image"]');
  if (twitterImage && ogImage) {
    twitterImage.setAttribute('content', ogImage);
  }
};

export const resetMetaTags = () => {
  updateMetaTags({
    title: "ShopmTaani - Campus & Mtaa Marketplace | Buy & Sell in Kenya",
    description: "ShopmTaani - The best campus and mtaa marketplace in Kenya. Buy and sell phones, clothes, electronics, food, and more from students and local sellers. Fast, safe, and easy!",
    ogUrl: "https://shoptaani.store",
    ogImage: "https://shoptaani.store/og-image.svg"
  });
};

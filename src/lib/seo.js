export const addBreadcrumbSchema = (breadcrumbs) => {
  const existingSchema = document.getElementById('breadcrumb-schema');
  if (existingSchema) {
    existingSchema.remove();
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": crumb.name,
      "item": crumb.url
    }))
  };

  const script = document.createElement('script');
  script.id = 'breadcrumb-schema';
  script.type = 'application/ld+json';
  script.text = JSON.stringify(schema);
  document.head.appendChild(script);

  return () => {
    const schemaToRemove = document.getElementById('breadcrumb-schema');
    if (schemaToRemove) {
      schemaToRemove.remove();
    }
  };
};

export const removeBreadcrumbSchema = () => {
  const schemaToRemove = document.getElementById('breadcrumb-schema');
  if (schemaToRemove) {
    schemaToRemove.remove();
  }
};

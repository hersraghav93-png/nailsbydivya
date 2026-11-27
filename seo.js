/* Product metadata uses the same public catalogue response as the shopping view. */
window.NailsSeo = (() => {
  const origin = "https://nailsbydivya.store";
  const requestedSku = new URLSearchParams(location.search).get("set")?.toUpperCase();

  function meta(attribute, name, value) {
    let element = document.querySelector(`meta[${attribute}="${name}"]`);
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attribute, name);
      document.head.append(element);
    }
    element.content = value;
  }

  function imageUrl(value) {
    if (!value) return null;
    try {
      const url = new URL(value, origin);
      return url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }

  function readSchema() {
    const node = document.getElementById("studio-structured-data");
    if (!node) return null;
    try {
      const schema = JSON.parse(node.textContent);
      return Array.isArray(schema["@graph"]) ? { node, schema } : null;
    } catch {
      return null;
    }
  }

  function updateProduct(product, verified = false) {
    if (!requestedSku || product?.sku !== requestedSku || typeof product.name !== "string" || !product.name.trim()) return;
    if (verified && product.isArchived === true) {
      markUnavailable();
      return;
    }
    const url = `${origin}/?set=${encodeURIComponent(requestedSku)}`;
    const title = `${product.name} Press-On Nails | Nails by Divya`;
    const description = typeof product.description === "string"
      ? product.description.replace(/\s+/g, " ").trim() : "";
    const image = imageUrl(product.primaryImageUrl || product.images?.[0]?.imageUrl);
    document.title = title;
    document.querySelector('link[rel="canonical"]').href = url;
    meta("name", "robots", "index, follow, max-image-preview:large");
    meta("name", "description", description);
    meta("property", "og:type", "product");
    meta("property", "og:url", url);
    meta("property", "og:title", title);
    meta("property", "og:description", description);
    meta("name", "twitter:title", title);
    meta("name", "twitter:description", description);
    if (image) {
      meta("property", "og:image", image);
      meta("property", "og:image:alt", product.name);
      meta("name", "twitter:image", image);
      meta("name", "twitter:image:alt", product.name);
      // The product may have different dimensions from the homepage photograph.
      document.querySelectorAll('meta[property="og:image:width"], meta[property="og:image:height"]')
        .forEach((node) => node.remove());
    }

    const data = readSchema();
    if (!data) return;
    data.schema["@graph"] = data.schema["@graph"].filter((entity) => entity["@type"] !== "Product");
    const page = data.schema["@graph"].find((entity) => entity["@type"] === "WebPage");
    if (page) {
      Object.assign(page, { "@id": url + "#webpage", url, name: title, description });
      delete page.mainEntity;
    }
    if (verified) {
      const item = {
        "@type": "Product", "@id": url + "#product", url,
        name: product.name, sku: product.sku, description,
        brand: { "@type": "Brand", name: "Nails by Divya" },
        mainEntityOfPage: { "@id": url + "#webpage" },
      };
      if (image) item.image = image;
      if (Number.isFinite(product.effectivePrice) && product.effectivePrice > 0 &&
          typeof product.isAvailable === "boolean") {
        item.offers = {
          "@type": "Offer", url, priceCurrency: "INR",
          price: product.effectivePrice.toFixed(2),
          seller: { "@id": origin + "/#business" },
          availability: "https://schema.org/" + (product.isAvailable
            ? (product.isMadeToOrder ? "MadeToOrder" : "InStock") : "OutOfStock"),
        };
      }
      data.schema["@graph"].push(item);
      if (page) page.mainEntity = { "@id": item["@id"] };
    }
    data.node.textContent = JSON.stringify(data.schema);
  }

  function markUnavailable() {
    if (!requestedSku) return;
    meta("name", "robots", "noindex, follow");
    const data = readSchema();
    if (!data) return;
    data.schema["@graph"] = data.schema["@graph"].filter((entity) => entity["@type"] !== "Product");
    const page = data.schema["@graph"].find((entity) => entity["@type"] === "WebPage");
    if (page) delete page.mainEntity;
    data.node.textContent = JSON.stringify(data.schema);
  }

  return { updateProduct, markUnavailable };
})();

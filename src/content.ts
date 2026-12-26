/** Everything commercial lives here, so it can be changed without touching the design. */
export const STUDIO = {
  name: "DesignnCode",
  site: "https://www.designncode.com/",
  contact: "https://www.designncode.com/contact",
  /** Digits only with country code, e.g. "9198XXXXXXXX". Leave empty to hide the WhatsApp button. */
  whatsapp: "",
};

export const DATE = "26 December 2026";

export const PRICE = {
  base: 84000,
  mixer: 20000,
  validDays: 30,
};

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");

/** ReFab's standard panel: 200 x 100 mm, about 100 g of textile waste each. */
export const PANEL = { area: 0.02, waste: 0.1 };

/** Our round number for turning kilos into shirts people can picture. */
export const SHIRT_KG = 0.2;

export const NEEDS = [
  "Original logo files, yours and your three supporters'",
  "High-resolution photos of real panels",
  "Founder names, roles and photos",
  "Panel coverage and joint size, confirmed",
  "The WhatsApp number, who answers it and when",
  "Two or three domain names you like",
  "The investor deck, or how to handle requests for it",
];

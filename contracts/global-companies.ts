import type { IndustryId } from "./industries";

/**
 * TORA UNIVERSAL — Global Enterprise Directory.
 * Public identity data only (name, country, economic sector). Being listed here
 * never grants access to any private workspace: each company environment is
 * created explicitly by an owner and stays isolated server-side.
 */
export type GlobalCompany = {
  id: string;
  name: string;
  country: string;
  industry: IndustryId;
};

function slugify(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const c = (name: string, country: string, industry: IndustryId): GlobalCompany => ({
  id: slugify(name),
  name,
  country,
  industry,
});

export const GLOBAL_COMPANIES: GlobalCompany[] = [
  // Automotive & equipment
  c("Toyota", "JP", "automotive"), c("Volkswagen Group", "DE", "automotive"),
  c("Mercedes-Benz", "DE", "automotive"), c("BMW", "DE", "automotive"),
  c("Audi", "DE", "automotive"), c("Porsche", "DE", "automotive"),
  c("Ford Motor Company", "US", "automotive"), c("General Motors", "US", "automotive"),
  c("Honda", "JP", "automotive"), c("Nissan", "JP", "automotive"),
  c("Hyundai Motor", "KR", "automotive"), c("Kia", "KR", "automotive"),
  c("Renault", "FR", "automotive"), c("Peugeot", "FR", "automotive"),
  c("Stellantis", "NL", "automotive"), c("Volvo Cars", "SE", "automotive"),
  c("Tesla", "US", "automotive"), c("BYD", "CN", "automotive"),
  c("Geely", "CN", "automotive"), c("SAIC Motor", "CN", "automotive"),
  c("Chery", "CN", "automotive"), c("Great Wall Motor", "CN", "automotive"),
  c("Suzuki", "JP", "automotive"), c("Mazda", "JP", "automotive"),
  c("Subaru", "JP", "automotive"), c("Mitsubishi Motors", "JP", "automotive"),
  c("Isuzu", "JP", "automotive"), c("Tata Motors", "IN", "automotive"),
  c("Mahindra & Mahindra", "IN", "automotive"), c("Ferrari", "IT", "automotive"),
  c("Lamborghini", "IT", "automotive"), c("Bentley", "GB", "automotive"),
  c("Jaguar Land Rover", "GB", "automotive"), c("Daimler Truck", "DE", "automotive"),
  c("Volvo Group", "SE", "automotive"), c("Scania", "SE", "automotive"),
  c("MAN Truck & Bus", "DE", "automotive"), c("Iveco", "IT", "automotive"),
  c("PACCAR", "US", "automotive"), c("Bosch", "DE", "automotive"),
  c("Denso", "JP", "automotive"), c("Continental", "DE", "automotive"),
  c("ZF Friedrichshafen", "DE", "automotive"), c("Michelin", "FR", "automotive"),
  c("Bridgestone", "JP", "automotive"), c("Goodyear", "US", "automotive"),
  c("Valeo", "FR", "automotive"), c("Magna International", "CA", "automotive"),
  // Beverages
  c("Coca-Cola", "US", "beverage"), c("PepsiCo", "US", "beverage"),
  c("Red Bull", "AT", "beverage"), c("Monster Beverage", "US", "beverage"),
  c("Keurig Dr Pepper", "US", "beverage"), c("Anheuser-Busch InBev", "BE", "beverage"),
  c("Heineken", "NL", "beverage"), c("Carlsberg", "DK", "beverage"),
  c("Diageo", "GB", "beverage"), c("Pernod Ricard", "FR", "beverage"),
  c("Suntory", "JP", "beverage"), c("Asahi Group", "JP", "beverage"),
  c("Kirin Holdings", "JP", "beverage"), c("Molson Coors", "US", "beverage"),
  c("Constellation Brands", "US", "beverage"), c("Starbucks", "US", "beverage"),
  c("JDE Peet's", "NL", "beverage"), c("Lavazza", "IT", "beverage"),
  c("Illycaffè", "IT", "beverage"), c("Ifri", "DZ", "beverage"),
  c("Hamoud Boualem", "DZ", "beverage"), c("NCA Rouiba", "DZ", "beverage"),
  // Food & agro-industry
  c("Nestlé", "CH", "food"), c("Danone", "FR", "food"),
  c("Unilever", "GB", "food"), c("Kraft Heinz", "US", "food"),
  c("Mondelez International", "US", "food"), c("Mars", "US", "food"),
  c("Ferrero", "IT", "food"), c("General Mills", "US", "food"),
  c("Kellogg's", "US", "food"), c("Lactalis", "FR", "food"),
  c("Arla Foods", "DK", "food"), c("FrieslandCampina", "NL", "food"),
  c("Grupo Bimbo", "MX", "food"), c("Barilla", "IT", "food"),
  c("McCain Foods", "CA", "food"), c("Tyson Foods", "US", "food"),
  c("JBS", "BR", "food"), c("Bel Group", "FR", "food"),
  c("Savencia Fromage & Dairy", "FR", "food"), c("Bonduelle", "FR", "food"),
  c("McCormick & Company", "US", "food"), c("Cevital", "DZ", "food"),
  c("Soummam", "DZ", "food"), c("Tchin-Lait", "DZ", "food"),
  // Pharmaceutical
  c("Pfizer", "US", "pharma"), c("Novartis", "CH", "pharma"),
  c("Roche", "CH", "pharma"), c("Merck & Co.", "US", "pharma"),
  c("Johnson & Johnson", "US", "pharma"), c("Sanofi", "FR", "pharma"),
  c("AstraZeneca", "GB", "pharma"), c("GSK", "GB", "pharma"),
  c("Eli Lilly", "US", "pharma"), c("AbbVie", "US", "pharma"),
  c("Bristol Myers Squibb", "US", "pharma"), c("Takeda", "JP", "pharma"),
  c("Bayer", "DE", "pharma"), c("Boehringer Ingelheim", "DE", "pharma"),
  c("Novo Nordisk", "DK", "pharma"), c("Amgen", "US", "pharma"),
  c("Gilead Sciences", "US", "pharma"), c("Moderna", "US", "pharma"),
  c("BioNTech", "DE", "pharma"), c("Servier", "FR", "pharma"),
  c("SAIDAL", "DZ", "pharma"), c("Biopharm", "DZ", "pharma"),
  // Technology & electronics
  c("Apple", "US", "technology"), c("Microsoft", "US", "technology"),
  c("Google", "US", "technology"), c("Samsung Electronics", "KR", "technology"),
  c("Sony", "JP", "technology"), c("LG Electronics", "KR", "technology"),
  c("Panasonic", "JP", "technology"), c("Huawei", "CN", "technology"),
  c("Xiaomi", "CN", "technology"), c("Lenovo", "CN", "technology"),
  c("Dell Technologies", "US", "technology"), c("HP Inc.", "US", "technology"),
  c("Intel", "US", "technology"), c("AMD", "US", "technology"),
  c("NVIDIA", "US", "technology"), c("TSMC", "TW", "technology"),
  c("Qualcomm", "US", "technology"), c("Broadcom", "US", "technology"),
  c("Texas Instruments", "US", "technology"), c("IBM", "US", "technology"),
  c("Oracle", "US", "technology"), c("SAP", "DE", "technology"),
  c("Salesforce", "US", "technology"), c("Adobe", "US", "technology"),
  c("Cisco Systems", "US", "technology"), c("Nokia", "FI", "technology"),
  c("Ericsson", "SE", "technology"), c("ZTE", "CN", "technology"),
  c("Honor", "CN", "technology"), c("Oppo", "CN", "technology"),
  c("Vivo", "CN", "technology"), c("TCL", "CN", "technology"),
  c("Hisense", "CN", "technology"), c("Philips", "NL", "technology"),
  c("Siemens", "DE", "technology"), c("ABB", "CH", "technology"),
  c("Hitachi", "JP", "technology"), c("Toshiba", "JP", "technology"),
  c("Fujitsu", "JP", "technology"), c("NEC", "JP", "technology"),
  c("Canon", "JP", "technology"), c("Epson", "JP", "technology"),
  c("ASML", "NL", "technology"), c("Infineon", "DE", "technology"),
  c("STMicroelectronics", "CH", "technology"), c("MediaTek", "TW", "technology"),
  c("Condor Electronics", "DZ", "technology"), c("Brandt Algérie", "DZ", "technology"),
  // Energy
  c("Saudi Aramco", "SA", "energy"), c("ExxonMobil", "US", "energy"),
  c("Chevron", "US", "energy"), c("Shell", "GB", "energy"),
  c("BP", "GB", "energy"), c("TotalEnergies", "FR", "energy"),
  c("Eni", "IT", "energy"), c("Equinor", "NO", "energy"),
  c("Repsol", "ES", "energy"), c("PetroChina", "CN", "energy"),
  c("Sinopec", "CN", "energy"), c("CNOOC", "CN", "energy"),
  c("Gazprom", "RU", "energy"), c("Rosneft", "RU", "energy"),
  c("Lukoil", "RU", "energy"), c("Petrobras", "BR", "energy"),
  c("Petronas", "MY", "energy"), c("Sonatrach", "DZ", "energy"),
  c("Sonelgaz", "DZ", "energy"), c("QatarEnergy", "QA", "energy"),
  c("ADNOC", "AE", "energy"), c("Kuwait Petroleum Corporation", "KW", "energy"),
  c("Marathon Petroleum", "US", "energy"), c("Valero Energy", "US", "energy"),
  c("ConocoPhillips", "US", "energy"), c("SLB", "US", "energy"),
  c("Halliburton", "US", "energy"), c("Baker Hughes", "US", "energy"),
  c("NextEra Energy", "US", "energy"), c("Iberdrola", "ES", "energy"),
  c("Enel", "IT", "energy"), c("EDF", "FR", "energy"),
  c("Engie", "FR", "energy"), c("Schneider Electric", "FR", "energy"),
  // Aviation & aerospace
  c("Airbus", "FR", "aviation"), c("Boeing", "US", "aviation"),
  c("Lockheed Martin", "US", "aviation"), c("RTX", "US", "aviation"),
  c("Safran", "FR", "aviation"), c("Thales", "FR", "aviation"),
  c("Rolls-Royce Holdings", "GB", "aviation"), c("Embraer", "BR", "aviation"),
  c("Bombardier", "CA", "aviation"), c("Air France-KLM", "FR", "aviation"),
  c("Lufthansa", "DE", "aviation"), c("Emirates", "AE", "aviation"),
  c("Qatar Airways", "QA", "aviation"), c("Turkish Airlines", "TR", "aviation"),
  c("Delta Air Lines", "US", "aviation"), c("United Airlines", "US", "aviation"),
  c("American Airlines", "US", "aviation"), c("Ryanair", "IE", "aviation"),
  c("easyJet", "GB", "aviation"), c("Air Algérie", "DZ", "aviation"),
  c("Tassili Airlines", "DZ", "aviation"), c("Singapore Airlines", "SG", "aviation"),
  c("Etihad Airways", "AE", "aviation"), c("Royal Air Maroc", "MA", "aviation"),
  c("EgyptAir", "EG", "aviation"),
  // Banking & insurance
  c("JPMorgan Chase", "US", "banking"), c("Bank of America", "US", "banking"),
  c("Citigroup", "US", "banking"), c("Wells Fargo", "US", "banking"),
  c("HSBC", "GB", "banking"), c("Barclays", "GB", "banking"),
  c("Lloyds Banking Group", "GB", "banking"), c("Standard Chartered", "GB", "banking"),
  c("BNP Paribas", "FR", "banking"), c("Crédit Agricole", "FR", "banking"),
  c("Société Générale", "FR", "banking"), c("Deutsche Bank", "DE", "banking"),
  c("Commerzbank", "DE", "banking"), c("UBS", "CH", "banking"),
  c("ING Group", "NL", "banking"), c("Santander", "ES", "banking"),
  c("BBVA", "ES", "banking"), c("UniCredit", "IT", "banking"),
  c("Intesa Sanpaolo", "IT", "banking"), c("Rabobank", "NL", "banking"),
  c("AXA", "FR", "banking"), c("Allianz", "DE", "banking"),
  c("Generali", "IT", "banking"), c("Zurich Insurance", "CH", "banking"),
  c("AIG", "US", "banking"), c("Prudential", "GB", "banking"),
  c("MetLife", "US", "banking"), c("Ping An Insurance", "CN", "banking"),
  c("ICBC", "CN", "banking"), c("China Construction Bank", "CN", "banking"),
  c("Bank of China", "CN", "banking"), c("Mitsubishi UFJ Financial Group", "JP", "banking"),
  c("Attijariwafa Bank", "MA", "banking"), c("Banque Extérieure d'Algérie", "DZ", "banking"),
  c("Banque Nationale d'Algérie", "DZ", "banking"),
  // Telecommunications
  c("AT&T", "US", "telecom"), c("Verizon", "US", "telecom"),
  c("T-Mobile US", "US", "telecom"), c("Vodafone", "GB", "telecom"),
  c("Deutsche Telekom", "DE", "telecom"), c("Orange", "FR", "telecom"),
  c("Telefónica", "ES", "telecom"), c("BT Group", "GB", "telecom"),
  c("Telecom Italia", "IT", "telecom"), c("China Mobile", "CN", "telecom"),
  c("China Telecom", "CN", "telecom"), c("NTT", "JP", "telecom"),
  c("SoftBank", "JP", "telecom"), c("KDDI", "JP", "telecom"),
  c("América Móvil", "MX", "telecom"), c("MTN Group", "ZA", "telecom"),
  c("Safaricom", "KE", "telecom"), c("Ooredoo", "QA", "telecom"),
  c("e& (Etisalat)", "AE", "telecom"), c("STC", "SA", "telecom"),
  c("Zain", "KW", "telecom"), c("Maroc Telecom", "MA", "telecom"),
  c("Algérie Télécom", "DZ", "telecom"), c("Mobilis", "DZ", "telecom"),
  c("Djezzy", "DZ", "telecom"),
  // Retail & consumer brands
  c("Walmart", "US", "retail"), c("Amazon", "US", "retail"),
  c("Costco", "US", "retail"), c("Target", "US", "retail"),
  c("The Home Depot", "US", "retail"), c("Lowe's", "US", "retail"),
  c("Carrefour", "FR", "retail"), c("Auchan", "FR", "retail"),
  c("E.Leclerc", "FR", "retail"), c("Les Mousquetaires", "FR", "retail"),
  c("Casino Group", "FR", "retail"), c("Lidl", "DE", "retail"),
  c("Aldi", "DE", "retail"), c("REWE Group", "DE", "retail"),
  c("Tesco", "GB", "retail"), c("Sainsbury's", "GB", "retail"),
  c("Marks & Spencer", "GB", "retail"), c("IKEA", "SE", "retail"),
  c("Inditex", "ES", "retail"), c("H&M", "SE", "retail"),
  c("Fast Retailing", "JP", "retail"), c("Nike", "US", "retail"),
  c("Adidas", "DE", "retail"), c("Puma", "DE", "retail"),
  c("Decathlon", "FR", "retail"), c("Alibaba", "CN", "retail"),
  c("JD.com", "CN", "retail"), c("Rakuten", "JP", "retail"),
  c("Coupang", "KR", "retail"), c("Mercado Libre", "AR", "retail"),
  c("Best Buy", "US", "retail"), c("Walgreens Boots Alliance", "US", "retail"),
  c("CVS Health", "US", "retail"),
  // Logistics & transport
  c("DHL Group", "DE", "logistics"), c("UPS", "US", "logistics"),
  c("FedEx", "US", "logistics"), c("Maersk", "DK", "logistics"),
  c("MSC", "CH", "logistics"), c("CMA CGM", "FR", "logistics"),
  c("COSCO Shipping", "CN", "logistics"), c("Hapag-Lloyd", "DE", "logistics"),
  c("Kuehne+Nagel", "CH", "logistics"), c("DSV", "DK", "logistics"),
  c("DB Schenker", "DE", "logistics"), c("XPO Logistics", "US", "logistics"),
  c("C.H. Robinson", "US", "logistics"), c("Nippon Express", "JP", "logistics"),
  c("GEODIS", "FR", "logistics"), c("CEVA Logistics", "FR", "logistics"),
  c("DP World", "AE", "logistics"), c("SNCF", "FR", "logistics"),
  c("Deutsche Bahn", "DE", "logistics"), c("La Poste", "FR", "logistics"),
  c("Royal Mail", "GB", "logistics"), c("Yamato Transport", "JP", "logistics"),
  // Steel & metals
  c("ArcelorMittal", "LU", "steel"), c("Nippon Steel", "JP", "steel"),
  c("POSCO", "KR", "steel"), c("China Baowu Steel Group", "CN", "steel"),
  c("HBIS Group", "CN", "steel"), c("JFE Steel", "JP", "steel"),
  c("Tata Steel", "IN", "steel"), c("JSW Steel", "IN", "steel"),
  c("Nucor", "US", "steel"), c("U.S. Steel", "US", "steel"),
  c("ThyssenKrupp", "DE", "steel"), c("Voestalpine", "AT", "steel"),
  c("SSAB", "SE", "steel"), c("Gerdau", "BR", "steel"),
  c("Tenaris", "LU", "steel"), c("Vallourec", "FR", "steel"),
  c("Tosyali Algérie", "DZ", "steel"),
  // Chemicals
  c("BASF", "DE", "chemical"), c("Dow", "US", "chemical"),
  c("DuPont", "US", "chemical"), c("LyondellBasell", "NL", "chemical"),
  c("SABIC", "SA", "chemical"), c("Evonik", "DE", "chemical"),
  c("Covestro", "DE", "chemical"), c("Solvay", "BE", "chemical"),
  c("Arkema", "FR", "chemical"), c("Air Liquide", "FR", "chemical"),
  c("Linde", "IE", "chemical"), c("AkzoNobel", "NL", "chemical"),
  c("PPG Industries", "US", "chemical"), c("Sherwin-Williams", "US", "chemical"),
  c("Henkel", "DE", "chemical"), c("3M", "US", "chemical"),
  c("Eastman Chemical", "US", "chemical"), c("Asahi Kasei", "JP", "chemical"),
  c("Toray Industries", "JP", "chemical"),
  // Agriculture
  c("Deere & Company", "US", "agriculture"), c("CNH Industrial", "NL", "agriculture"),
  c("AGCO", "US", "agriculture"), c("Kubota", "JP", "agriculture"),
  c("CLAAS", "DE", "agriculture"), c("Archer Daniels Midland", "US", "agriculture"),
  c("Bunge", "US", "agriculture"), c("Cargill", "US", "agriculture"),
  c("Louis Dreyfus Company", "NL", "agriculture"), c("Olam Group", "SG", "agriculture"),
  c("Wilmar International", "SG", "agriculture"), c("Nutrien", "CA", "agriculture"),
  c("Yara International", "NO", "agriculture"), c("Mosaic", "US", "agriculture"),
  c("Syngenta", "CH", "agriculture"), c("Corteva", "US", "agriculture"),
  // Hospitality & food service
  c("Marriott International", "US", "hospitality"), c("Hilton", "US", "hospitality"),
  c("Hyatt", "US", "hospitality"), c("Accor", "FR", "hospitality"),
  c("IHG Hotels & Resorts", "GB", "hospitality"), c("Wyndham Hotels", "US", "hospitality"),
  c("Radisson Hotel Group", "BE", "hospitality"), c("Four Seasons", "CA", "hospitality"),
  c("Meliá Hotels International", "ES", "hospitality"), c("NH Hotel Group", "ES", "hospitality"),
  c("Club Med", "FR", "hospitality"), c("McDonald's", "US", "hospitality"),
  c("Restaurant Brands International", "CA", "hospitality"), c("Yum! Brands", "US", "hospitality"),
  c("Domino's Pizza", "US", "hospitality"), c("Sodexo", "FR", "hospitality"),
  c("Compass Group", "GB", "hospitality"), c("Elior Group", "FR", "hospitality"),
  // Construction, cement & materials
  c("Vinci", "FR", "construction"), c("Bouygues", "FR", "construction"),
  c("Eiffage", "FR", "construction"), c("ACS Group", "ES", "construction"),
  c("Hochtief", "DE", "construction"), c("Strabag", "AT", "construction"),
  c("Skanska", "SE", "construction"), c("Balfour Beatty", "GB", "construction"),
  c("Bechtel", "US", "construction"), c("Fluor", "US", "construction"),
  c("Larsen & Toubro", "IN", "construction"), c("China State Construction Engineering", "CN", "construction"),
  c("Saint-Gobain", "FR", "construction"), c("Holcim", "CH", "construction"),
  c("Heidelberg Materials", "DE", "construction"), c("Cemex", "MX", "construction"),
  c("Buzzi", "IT", "construction"), c("CRH", "IE", "construction"),
  c("Sika", "CH", "construction"), c("Cosider", "DZ", "construction"),
  c("ETRHB Haddad", "DZ", "construction"),
  // Algerian companies — food, industry, banking, services
  c("Bimo (Biscuiterie Moderne)", "DZ", "food"), c("BIFA", "DZ", "food"),
  c("Groupe Rami Hamoud", "DZ", "food"), c("Faderco", "DZ", "chemical"),
  c("GICA", "DZ", "construction"), c("Lafarge Algérie", "DZ", "construction"),
  c("SNVI", "DZ", "automotive"), c("ENIE", "DZ", "technology"),
  c("Naftal", "DZ", "energy"), c("Algérie Poste", "DZ", "logistics"),
  c("EMS Champion Post", "DZ", "logistics"), c("Ardis", "DZ", "retail"),
  c("UNO Algérie", "DZ", "retail"),
  c("Crédit Populaire d'Algérie (CPA)", "DZ", "banking"),
  c("Banque de Développement Local (BDL)", "DZ", "banking"),
  c("CNEP-Banque", "DZ", "banking"), c("Al Baraka Bank Algeria", "DZ", "banking"),
  c("SAA Assurances", "DZ", "banking"), c("CAAT Assurances", "DZ", "banking"),
  c("CASH Assurances", "DZ", "banking"), c("Ooredoo Algérie", "DZ", "telecom"),
  // Additional global companies
  c("L'Oréal", "FR", "chemical"), c("Procter & Gamble", "US", "chemical"),
  c("Colgate-Palmolive", "US", "chemical"), c("Kimberly-Clark", "US", "chemical"),
  c("Haier", "CN", "technology"), c("Midea", "CN", "technology"),
  c("Gree Electric", "CN", "technology"), c("Changan Automobile", "CN", "automotive"),
  c("NIO", "CN", "automotive"), c("XPeng", "CN", "automotive"),
  c("Li Auto", "CN", "automotive"), c("Rivian", "US", "automotive"),
  c("VinFast", "VN", "automotive"),
];

const POPULAR_IDS = [
  "mercedes-benz", "coca-cola", "toyota", "apple", "microsoft", "samsung-electronics",
  "sonatrach", "airbus", "nestle", "carrefour", "dhl-group", "holcim",
];

export function popularCompanies(): GlobalCompany[] {
  return POPULAR_IDS.map(id => GLOBAL_COMPANIES.find(company => company.id === id)).filter(
    (company): company is GlobalCompany => Boolean(company)
  );
}

export function normalizeCompanySearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Recherche intelligente — deterministic prefix-first ranking, no guessing. */
export function searchGlobalCompanies(query: string, limit = 30): GlobalCompany[] {
  const needle = normalizeCompanySearch(query);
  if (!needle) return [];
  const needleCompact = needle.replaceAll(" ", "");
  const scored: Array<{ company: GlobalCompany; score: number }> = [];
  for (const company of GLOBAL_COMPANIES) {
    const name = normalizeCompanySearch(company.name);
    const compact = name.replaceAll(" ", "");
    let score = 0;
    if (name === needle || compact === needleCompact) score = 100;
    else if (name.startsWith(needle)) score = 70;
    else if (name.split(" ").some(word => word.startsWith(needle))) score = 50;
    else if (compact.startsWith(needleCompact)) score = 45;
    else if (name.includes(needle)) score = 30;
    else if (compact.includes(needleCompact)) score = 25;
    else if (company.country.toLowerCase() === needle) score = 10;
    if (score > 0) scored.push({ company, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.company.name.localeCompare(b.company.name))
    .slice(0, limit)
    .map(entry => entry.company);
}

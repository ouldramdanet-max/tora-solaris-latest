import { CATALOG_TAXONOMY } from "@/data/catalogTaxonomy";

export type CatalogClassificationValue = {
  category: string;
  subcategory: string;
  familyCode: string;
  subfamilyCode: string;
  categoryCode: string;
  categoryLabel: string;
  supplierReference: string;
  buyer: string;
  supplier: string;
  assignment: string;
  oldFamily: string;
  oldSubfamily: string;
};

export function CatalogClassificationFields({
  value,
  onChange,
}: {
  value: CatalogClassificationValue;
  onChange: (patch: Partial<CatalogClassificationValue>) => void;
}) {
  const family = CATALOG_TAXONOMY.find(item => item.code === value.familyCode);
  const subfamily = family?.subfamilies.find(item => item.code === value.subfamilyCode);

  return (
    <section className="catalog-classification-fields">
      <div className="form-section-heading">
        <strong>Classification native du catalogue</strong>
        <span>12 familles · 46 sous-familles · 175 catégories</span>
      </div>
      <div className="field-row three">
        <label className="field">
          <span>Code famille</span>
          <select
            value={value.familyCode}
            onChange={event => {
              const selected = CATALOG_TAXONOMY.find(item => item.code === event.target.value);
              onChange({
                familyCode: selected?.code || "",
                category: selected?.name || "",
                subfamilyCode: "",
                subcategory: "",
                categoryCode: "",
                categoryLabel: "",
              });
            }}
          >
            <option value="">Famille personnalisée</option>
            {CATALOG_TAXONOMY.map(item => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Famille *</span>
          <input required value={value.category} onChange={event => onChange({ category: event.target.value })} />
        </label>
        <label className="field">
          <span>Ancienne famille</span>
          <input value={value.oldFamily} onChange={event => onChange({ oldFamily: event.target.value })} />
        </label>
      </div>
      <div className="field-row three">
        <label className="field">
          <span>Code sous-famille</span>
          <select
            value={value.subfamilyCode}
            onChange={event => {
              const selected = family?.subfamilies.find(item => item.code === event.target.value);
              onChange({
                subfamilyCode: selected?.code || "",
                subcategory: selected?.name || "",
                categoryCode: "",
                categoryLabel: "",
              });
            }}
          >
            <option value="">Sous-famille personnalisée</option>
            {family?.subfamilies.map(item => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Sous-famille</span>
          <input value={value.subcategory} onChange={event => onChange({ subcategory: event.target.value })} />
        </label>
        <label className="field">
          <span>Ancienne sous-famille</span>
          <input value={value.oldSubfamily} onChange={event => onChange({ oldSubfamily: event.target.value })} />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>Code catégorie</span>
          <select
            value={value.categoryCode}
            onChange={event => {
              const selected = subfamily?.categories.find(item => item.code === event.target.value);
              onChange({ categoryCode: selected?.code || "", categoryLabel: selected?.name || "" });
            }}
          >
            <option value="">Catégorie personnalisée</option>
            {subfamily?.categories.map(item => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Catégorie</span>
          <input value={value.categoryLabel} onChange={event => onChange({ categoryLabel: event.target.value })} />
        </label>
      </div>
      <div className="field-row three">
        <label className="field"><span>Référence fournisseur</span><input value={value.supplierReference} onChange={event => onChange({ supplierReference: event.target.value })} /></label>
        <label className="field"><span>Acheteur</span><input value={value.buyer} onChange={event => onChange({ buyer: event.target.value })} /></label>
        <label className="field"><span>Fournisseur</span><input value={value.supplier} onChange={event => onChange({ supplier: event.target.value })} /></label>
      </div>
      <label className="field"><span>Affectation</span><input value={value.assignment} onChange={event => onChange({ assignment: event.target.value })} placeholder="Magasin, camion, centrale, engin…" /></label>
    </section>
  );
}

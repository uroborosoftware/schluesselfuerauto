import React from 'react';
import { specLabel, specValue, supplierNote } from '@/lib/specs';
import { t } from '@/i18n';
import type { ShopProduct } from '@/lib/shopCatalog';

/**
 * The detail blocks under the fold.
 *
 * The specification table used to be four fixed rows — "Merk: Aftermarket",
 * "Conditie: Nieuw", "Geschikt voor: Universeel / Diverse modellen" and
 * "Keurmerk: CE gecertificeerd" — identical on every product, reading
 * `product.brand`, a field that does not exist on a catalogue entry. Nothing
 * on the page said 433 MHz or PCF7947, which are the two things that decide
 * whether the key can be made to work.
 *
 * It now renders `product.specs`, which scripts/build-catalog.mjs fills from
 * A-Key's own published specification block.
 *
 * The CE claim is gone: we do not hold the declaration of conformity for these
 * parts, and stating a certification we cannot produce on request is not a
 * claim to make on 944 product pages.
 */

/** What is physically in the box, by what the product is. */
function boxContents(product: ShopProduct): string[] {
  const title = product.titleNl;

  switch (product.category) {
    case 'behuizingen':
      return [`1x ${title}`, t('prod.box.shell')];
    case 'printplaten':
      return [`1x ${title}`, t('prod.box.pcb')];
    case 'sleutelbaarden':
      return [`1x ${title}`, t('prod.box.blade')];
    case 'transponders':
      return [`1x ${title}`, t('prod.box.transponder')];
    case 'noodsleutels':
      return [`1x ${title}`];
    default:
      return [`1x ${title}`, t('prod.box.battery'), t('prod.box.toLearn')];
  }
}

/** The programming question, answered for what this product actually is. */
function programmingAnswer(product: ShopProduct): string {
  switch (product.category) {
    case 'behuizingen':
      return t('prod.prog.shell');
    case 'sleutelbaarden':
      return t('prod.prog.blade');
    case 'printplaten':
      return t('prod.prog.pcb');
    default:
      return t('prod.prog.key');
  }
}

export default function ProductAccordions({ product }: { product: ShopProduct }) {
  const containerStyle = {
    background: '#fff',
    borderRadius: '12px',
    border: '1px solid #e5e5e5',
    overflow: 'hidden',
    marginBottom: '1rem',
  };

  const titleStyle = { fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'inherit' };

  const specs = product.specs ?? [];

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>

      {/* Specificaties */}
      <details style={containerStyle} open>
        <summary className="faq-question" style={{ padding: '1.5rem', background: '#fff', borderBottom: '1px solid #f1f5f9' }}>
          <h2 style={titleStyle}>{t('prod.specs')}</h2>
          <svg className="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </summary>
        <div style={{ padding: '1.5rem 2rem 2rem' }}>
          {specs.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
              <tbody>
                {specs.map(([label, value]) => (
                  <tr key={label} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <th
                      scope="row"
                      style={{ padding: '0.85rem 0', fontWeight: 600, width: '34%', color: '#334155', textAlign: 'left' }}
                    >
                      {specLabel(label)}
                    </th>
                    <td style={{ padding: '0.85rem 0', color: '#0f172a' }}>{specValue(value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ color: '#475569', margin: 0 }}>{t('prod.noSpecs')}</p>
          )}

          <p style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.85rem', color: '#64748b' }}>
            {t('prod.specsNote')}
          </p>
        </div>
      </details>

      {/* Beschrijving */}
      <details style={containerStyle}>
        <summary className="faq-question" style={{ padding: '1.5rem', background: '#fff', borderBottom: '1px solid #f1f5f9' }}>
          <h2 style={titleStyle}>{t('prod.productInfo')}</h2>
          <svg className="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </summary>
        <div style={{ padding: '2rem' }}>
          {/*
            Laid out, not run together. The supplier writes these as a list —
            a couple of feature lines, then one line per make with its models
            — and printing that as a single paragraph made eleven lines of
            prose in which nobody could find their own car.
          */}
          {product.content ? (
            <>
              {product.content.intro.map((line) => (
                <p key={line} style={{ color: '#1a1a1a', fontSize: '0.95rem', lineHeight: 1.7, margin: '0 0 .75rem' }}>
                  {line}
                </p>
              ))}

              {product.content.vehicles.length > 0 && (
                <div style={{ marginTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '.78rem', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#64748b', margin: '0 0 1rem' }}>
                    {t('title.fitsFor')}
                  </h3>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1.25rem 2rem' }}>
                    {product.content.vehicles.map((group) => (
                      <div key={group.make}>
                        <p style={{ margin: '0 0 .35rem', fontWeight: 800, color: '#0f172a', fontSize: '.98rem' }}>
                          {group.make}
                          {group.note && (
                            <span style={{ fontWeight: 500, color: '#64748b', fontSize: '.82rem' }}> — {group.note}</span>
                          )}
                        </p>
                        <ul style={{ margin: 0, paddingLeft: '1.1rem', color: '#334155', fontSize: '.9rem', lineHeight: 1.75 }}>
                          {group.models.map((model) => (
                            <li key={model}>{model}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {product.content.chips.length > 0 && (
                <div style={{ marginTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '.78rem', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#64748b', margin: '0 0 .6rem' }}>
                    {t('prod.chips')}
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.35rem' }}>
                    {product.content.chips.map((chip) => (
                      <span key={chip} style={{ background: '#f1f5f9', borderRadius: 5, padding: '.2rem .5rem', fontSize: '.82rem', color: '#0f172a', fontFamily: 'ui-monospace, monospace' }}>
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : product.descriptionNl ? (
            /*
             * descriptionNl is HTML — scripts/product-copy.mjs writes it with
             * paragraphs and lists, because a parts description read as a
             * paragraph is a paragraph nobody reads. Printed as text it showed
             * the visitor "<p>Complete afstandsbediening…</p><h4>".
             */
            <div
              className="product-copy"
              style={{ color: '#1a1a1a', fontSize: '0.95rem', lineHeight: 1.7 }}
              dangerouslySetInnerHTML={{ __html: product.descriptionNl }}
            />
          ) : (
            <p style={{ color: '#1a1a1a', fontSize: '0.95rem', lineHeight: 1.7, margin: 0 }}>
              {t('prod.noDescription')}
            </p>
          )}

          {/*
            What the supplier writes that we could not put into Dutch without
            guessing. Shown as their own words, marked as German, rather than
            dropped — for a €272 adapter kit the detail is the whole decision —
            and rather than half-translated, which is how "Werkzeug zur De- en
            Montage" reached this site once before.
          */}
          {(product.supplierNote?.length ?? 0) > 0 && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #e2e8f0' }}>
              <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', margin: '0 0 .5rem', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {t('prod.goodToKnow')}
              </p>
              <ul lang="de" style={{ margin: 0, paddingLeft: '1.1rem', color: '#475569', fontSize: '0.88rem', lineHeight: 1.6 }}>
                {product.supplierNote!.map((line) => (
                  <li key={line}>{supplierNote(line)}</li>
                ))}
              </ul>
              <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '.75rem 0 0' }}>
                {t('prod.specsAsk')}
              </p>
            </div>
          )}
        </div>
      </details>

      {/* Wat zit er in de doos */}
      <details style={containerStyle}>
        <summary className="faq-question" style={{ padding: '1.5rem', background: '#fff', borderBottom: '1px solid #f1f5f9' }}>
          <h2 style={titleStyle}>{t('prod.inTheBox')}</h2>
          <svg className="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </summary>
        <div style={{ padding: '2rem' }}>
          <ul style={{ listStyleType: 'disc', paddingLeft: '1.5rem', lineHeight: 1.8, fontSize: '0.95rem', color: '#334155', margin: 0 }}>
            {boxContents(product).map((line) => (
              <li key={line}>{line}</li>
            ))}
            <li>{t('buy.usp.warranty')}</li>
          </ul>
        </div>
      </details>

      {/* Q&A */}
      <details style={containerStyle}>
        <summary className="faq-question" style={{ padding: '1.5rem', background: '#fff', borderBottom: '1px solid #f1f5f9' }}>
          <h2 style={titleStyle}>{t('advice.faq')}</h2>
          <svg className="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </summary>
        <div style={{ padding: '2rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem', fontSize: '1rem' }}>
              {t('prod.q.programming')}
            </h3>
            <p style={{ fontSize: '0.95rem', color: '#334155', margin: 0 }}>{programmingAnswer(product)}</p>
          </div>

          {product.frequency && (
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem', fontSize: '1rem' }}>
                {t('prod.q.freqPre')} {product.frequency} {t('prod.q.freqPost')}
              </h3>
              <p style={{ fontSize: '0.95rem', color: '#334155', margin: 0 }}>
                {t('prod.a.freq')}
              </p>
            </div>
          )}

          <div>
            <h3 style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem', fontSize: '1rem' }}>
              {t('prod.q.service')}
            </h3>
            <p style={{ fontSize: '0.95rem', color: '#334155', margin: 0 }}>
              {t('prod.a.service')} {t('pr.code.rule')}
            </p>
          </div>
        </div>
      </details>

    </div>
  );
}

# Property feature correction

Authoritative service definitions are the property brief. Prior React marketing and existing records are evidence of past presentation, not proof of ownership. The local database socket and live website were inaccessible. No inventory, gallery associations, rates or customer records were moved or deleted.

| Feature | Historical implementation | Correct owner and route | Backend ownership and status |
| --- | --- | --- | --- |
| Hotel rooms and availability | Room catalogue, accommodation wizard | Elparaiso · /elparaiso-hotel/rooms and /reservations | Facility.code scopes categories and availability. Caanan hotel booking is rejected. |
| Airbnb, studio, one-bedroom and private stays | /airbnb, /private-stays, shortstays API | Caanan · /caanan-resort/private-stays and /reservations | Only published units attached to the verified Caanan facility code appear. Legacy routes use the same scoped catalogue. Individual historical units need ownership review. |
| Conference packages and enquiries | /conferences, guest booking and catering | Each · /conference | Scoped packages and facility-owned event submissions. Capacity, seating and equipment require approved content. |
| Restaurant and food menus | Dining and group quotations | Each · /restaurant and /restaurant/menu | Published ServiceContent and MenuItem records scoped by exact property and service. No prices or menus seeded. |
| Bar and lounge | Historical dining and hospitality copy | Elparaiso · /bar-lounge | Separate bar and lounge menu groups. Caanan excludes these services. |
| Garden and kids zone | Historical gallery and experience copy promoted both as Elparaiso | Caanan · /garden and /kids-zone | Caanan-only property content and enquiry routes. Historical photos require explicit verification. |
| Photo gallery | /gallery, categories, lightbox | Each · /gallery | Facility association and compatible category required. Generic historic categories remain in administration, without public publication on these property galleries until classified. |
| Contacts and property enquiries | Email draft, verified account enquiries | Each · /contact and service pages | New facility-owned, throttled property enquiry endpoint. Uses the notification queue. Caanan phone/address/WhatsApp need verified values. |
| Management | Django admin and staff facility assignment | Shared administration | Service content and menu management for authorized facility managers and superusers. Property enquiries filtered by manager facility assignments. Existing operations remain under their existing facility permissions. |

## Deployment dependencies

Apply the new restaurant, gallery and enquiries schema migrations through the normal release process on a staging database first. The migrations add service content and menu records, enquiry ownership fields, and gallery category choices. They do not assign or seed operational content. No production migrations were run. Confirm there is an active verified Facility with code `caanan-resort` before enabling live inventory or form submission, then verify existing unit, gallery and staff foreign keys. Keep ambiguous records unpublished or outside the named-property scopes until reviewed.

Supply verified Caanan resort, private stay, garden, kids zone, venue and restaurant photography, plus approved Elparaiso conference hall, bar and lounge photographs. Publish each menu and hours independently. Review sender and team inbox configuration, SMTP delivery and MariaDB-backed authorization before cutover.

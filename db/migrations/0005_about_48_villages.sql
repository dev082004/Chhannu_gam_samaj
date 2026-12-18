-- The site shows only the samaj's 48 active villages and no longer mentions the original 96.
-- Replaces the sample About text, and only if it is still exactly the sample text, so an About
-- text that an admin has already written is left alone. Safe to run on the live database.
UPDATE site_settings
SET value = 'છન્નુ ગામ સમાજમાં ૪૮ ગામો છે. આ વેબસાઇટ સમાજના કાર્યક્રમો, યોજનાઓ અને સભ્યોની માહિતી એક જગ્યાએ આપે છે. (નમૂના લખાણ)'
WHERE key = 'about_gu'
  AND value = 'છન્નુ ગામ સમાજની રચના ૯૬ ગામોએ મળીને કરી હતી. આજે તેમાંથી ૪૮ ગામો સક્રિય છે. આ વેબસાઇટ સમાજના કાર્યક્રમો, યોજનાઓ અને સભ્યોની માહિતી એક જગ્યાએ આપે છે. (નમૂના લખાણ)';

UPDATE site_settings
SET value = 'Channu Gam Samaj brings together 48 villages. This website brings the samaj''s events, programs and member details together in one place. (Sample text)'
WHERE key = 'about_en'
  AND value = 'Channu Gam Samaj was formed by 96 villages, and 48 of them are active today. This website brings the samaj''s events, programs and member details together in one place. (Sample text)';

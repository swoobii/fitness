# Erzeugt die zusätzlichen Baukasten-Zutaten für data.js.
# Werte: kcal und Eiweiß je 100 g bzw. 100 ml (gerundete Richtwerte nach gängigen Nährwerttabellen, roh wenn nicht anders angegeben).
# Format je Zeile: (Name, Menge, Einheit, kcal/100, Eiweiß/100, Zusatz zur Menge z. B. "1 Stück")
import json, re, sys

G = {}

G['veg'] = [  # Gemüse einzeln, ergänzt die bestehende Gruppe
 ('Gurke', 150, 'g', 14, 0.6, ''), ('Tomate', 120, 'g', 18, 0.9, '1 Stück'), ('Cocktailtomaten', 150, 'g', 20, 1.0, ''),
 ('Paprika rot', 150, 'g', 31, 1.0, '1 Stück'), ('Paprika gelb', 150, 'g', 27, 1.0, '1 Stück'), ('Paprika grün', 150, 'g', 20, 0.9, '1 Stück'),
 ('Zucchini', 200, 'g', 17, 1.2, ''), ('Eisbergsalat', 100, 'g', 14, 0.9, ''), ('Kopfsalat', 100, 'g', 13, 1.3, ''),
 ('Rucola', 50, 'g', 25, 2.6, ''), ('Feldsalat', 75, 'g', 21, 2.0, ''), ('Romanasalat', 100, 'g', 17, 1.2, ''),
 ('Radicchio', 75, 'g', 23, 1.4, ''), ('Chicorée', 100, 'g', 17, 1.3, ''), ('Babyspinat', 75, 'g', 23, 2.9, ''),
 ('Mangold', 150, 'g', 19, 1.8, ''), ('Grünkohl', 150, 'g', 49, 4.3, ''), ('Wirsing', 150, 'g', 27, 2.0, ''),
 ('Weißkohl', 150, 'g', 25, 1.3, ''), ('Spitzkohl', 150, 'g', 24, 1.5, ''), ('Chinakohl', 150, 'g', 13, 1.2, ''),
 ('Pak Choi', 150, 'g', 13, 1.5, ''), ('Romanesco', 200, 'g', 31, 3.0, ''), ('Brokkolini', 150, 'g', 35, 3.0, ''),
 ('Champignons', 150, 'g', 22, 3.1, ''), ('Braune Champignons', 150, 'g', 22, 2.5, ''), ('Austernpilze', 150, 'g', 33, 3.3, ''),
 ('Shiitake', 100, 'g', 34, 2.2, ''), ('Pfifferlinge', 150, 'g', 32, 1.5, ''), ('Kräuterseitlinge', 150, 'g', 35, 2.0, ''),
 ('Steinpilze', 100, 'g', 26, 3.6, ''), ('Rote Zwiebel', 80, 'g', 40, 1.1, '1 Stück'), ('Frühlingszwiebeln', 50, 'g', 32, 1.8, ''),
 ('Schalotten', 40, 'g', 72, 2.5, ''), ('Knoblauch', 6, 'g', 149, 6.4, '2 Zehen'), ('Ingwer', 10, 'g', 80, 1.8, ''),
 ('Staudensellerie', 100, 'g', 16, 0.7, ''), ('Knollensellerie', 150, 'g', 42, 1.5, ''), ('Pastinake', 150, 'g', 75, 1.2, ''),
 ('Petersilienwurzel', 100, 'g', 55, 2.3, ''), ('Steckrübe', 150, 'g', 37, 1.1, ''), ('Rettich', 100, 'g', 18, 0.6, ''),
 ('Radieschen', 100, 'g', 16, 0.7, ''), ('Rote Bete gekocht', 150, 'g', 44, 1.7, ''), ('Topinambur', 150, 'g', 73, 2.0, ''),
 ('Schwarzwurzeln', 150, 'g', 60, 1.4, ''), ('Möhren gerieben', 100, 'g', 41, 0.9, ''), ('Butternutkürbis', 200, 'g', 45, 1.0, ''),
 ('Hokkaido-Kürbis', 200, 'g', 63, 1.7, ''), ('Zuckerschoten', 100, 'g', 42, 2.8, ''), ('Brechbohnen', 150, 'g', 31, 1.8, ''),
 ('Dicke Bohnen', 100, 'g', 88, 7.6, ''), ('Erbsen TK', 100, 'g', 77, 5.4, ''), ('Mais Kolben', 150, 'g', 96, 3.4, '1 Kolben'),
 ('Spargel grün', 250, 'g', 20, 2.2, ''), ('Spargel weiß', 250, 'g', 18, 1.9, ''), ('Artischockenherzen', 100, 'g', 47, 3.3, ''),
 ('Okra', 100, 'g', 33, 1.9, ''), ('Sojasprossen', 100, 'g', 30, 3.0, ''), ('Kresse', 10, 'g', 32, 2.6, ''),
 ('Oliven grün', 30, 'g', 145, 1.0, ''), ('Oliven schwarz', 30, 'g', 115, 0.8, ''), ('Getrocknete Tomaten', 20, 'g', 258, 14.0, ''),
 ('Kapern', 10, 'g', 23, 2.4, ''), ('Essiggurken', 100, 'g', 18, 0.5, ''), ('Peperoni eingelegt', 30, 'g', 27, 0.9, ''),
 ('Jalapeños', 20, 'g', 29, 0.9, ''), ('Chilischote', 10, 'g', 40, 1.9, ''), ('Rosenkohl TK', 150, 'g', 41, 3.4, ''),
 ('Kohlrabi roh', 150, 'g', 27, 1.7, ''), ('Blattspinat TK', 200, 'g', 23, 2.5, ''), ('Rahmspinat TK', 200, 'g', 70, 3.0, ''),
 ('Tomaten passiert', 200, 'g', 32, 1.4, ''), ('Tomaten gehackt (Dose)', 200, 'g', 21, 1.1, ''), ('Tomatenmark', 30, 'g', 82, 4.3, ''),
 ('Rotkohl aus dem Glas', 150, 'g', 64, 1.2, ''), ('Suppengemüse', 150, 'g', 30, 1.2, ''), ('Wokgemüse TK', 200, 'g', 30, 1.8, ''),
 ('Kaiserschoten TK', 150, 'g', 35, 2.8, ''), ('Pfannengemüse mediterran TK', 200, 'g', 45, 1.5, ''), ('Kartoffeln mehligkochend', 200, 'g', 72, 2.0, ''),
]

G['obst'] = [
 ('Birne', 170, 'g', 55, 0.4, '1 Stück'), ('Orange', 180, 'g', 47, 1.0, '1 Stück'), ('Mandarine', 80, 'g', 50, 0.7, '1 Stück'),
 ('Clementine', 70, 'g', 47, 0.9, '1 Stück'), ('Grapefruit', 250, 'g', 40, 0.7, '1 Stück'), ('Zitrone (Saft)', 40, 'ml', 22, 0.4, ''),
 ('Limette (Saft)', 30, 'ml', 25, 0.4, ''), ('Kiwi', 75, 'g', 58, 1.1, '1 Stück'), ('Mango', 200, 'g', 60, 0.8, ''),
 ('Ananas', 150, 'g', 50, 0.5, ''), ('Papaya', 150, 'g', 43, 0.5, ''), ('Melone (Honig)', 200, 'g', 36, 0.5, ''),
 ('Wassermelone', 300, 'g', 30, 0.6, ''), ('Weintrauben', 125, 'g', 69, 0.7, ''), ('Kirschen', 150, 'g', 63, 1.0, ''),
 ('Erdbeeren', 150, 'g', 32, 0.7, ''), ('Himbeeren', 125, 'g', 43, 1.3, ''), ('Heidelbeeren', 125, 'g', 42, 0.6, ''),
 ('Brombeeren', 125, 'g', 43, 1.2, ''), ('Johannisbeeren', 100, 'g', 44, 1.1, ''), ('Stachelbeeren', 100, 'g', 44, 0.8, ''),
 ('Beerenmischung TK', 150, 'g', 45, 1.0, ''), ('Pfirsich', 150, 'g', 41, 0.8, '1 Stück'), ('Nektarine', 150, 'g', 44, 1.0, '1 Stück'),
 ('Aprikose', 50, 'g', 43, 0.9, '1 Stück'), ('Pflaumen', 150, 'g', 47, 0.6, ''), ('Zwetschgen', 150, 'g', 50, 0.6, ''),
 ('Granatapfelkerne', 75, 'g', 74, 1.7, ''), ('Feigen frisch', 100, 'g', 63, 1.3, '2 Stück'), ('Datteln getrocknet', 30, 'g', 282, 2.5, '3 Stück'),
 ('Feigen getrocknet', 30, 'g', 250, 3.3, ''), ('Aprikosen getrocknet', 30, 'g', 240, 3.4, ''), ('Pflaumen getrocknet', 30, 'g', 230, 2.2, ''),
 ('Cranberrys getrocknet', 20, 'g', 330, 0.1, ''), ('Apfelchips', 20, 'g', 340, 1.5, ''), ('Mangostreifen getrocknet', 30, 'g', 320, 2.0, ''),
 ('Physalis', 50, 'g', 53, 1.9, ''), ('Litschis', 100, 'g', 66, 0.8, ''), ('Passionsfrucht', 40, 'g', 97, 2.2, '1 Stück'),
 ('Kaki', 200, 'g', 70, 0.6, '1 Stück'), ('Banane klein', 80, 'g', 93, 1.1, '1 Stück'), ('Apfel groß', 200, 'g', 54, 0.3, '1 Stück'),
 ('Rhabarber', 150, 'g', 14, 0.6, ''), ('Apfelmus ungesüßt', 100, 'g', 60, 0.3, ''), ('Pfirsiche in Saft (Dose)', 120, 'g', 50, 0.5, ''),
 ('Ananas in Saft (Dose)', 120, 'g', 55, 0.4, ''), ('Kokosnuss frisch', 30, 'g', 354, 3.3, ''), ('Sauerkirschen (Glas)', 100, 'g', 60, 0.7, ''),
 ('Quitte', 150, 'g', 57, 0.4, ''), ('Holunderbeeren', 50, 'g', 73, 0.7, ''),
]

G['milk'] = [  # Milchprodukte & Käse
 ('Vollmilch 3,5 %', 250, 'ml', 64, 3.3, ''), ('Laktosefreie Milch 1,5 %', 250, 'ml', 47, 3.4, ''), ('Buttermilch', 250, 'ml', 37, 3.5, ''),
 ('Kefir', 250, 'ml', 61, 3.4, ''), ('Naturjoghurt 3,5 %', 150, 'g', 64, 3.8, ''), ('Sojajoghurt natur', 150, 'g', 48, 4.0, ''),
 ('Skyr Vanille', 150, 'g', 80, 9.0, ''), ('Proteinpudding', 200, 'g', 75, 10.0, '1 Becher'), ('Quark 20 %', 250, 'g', 109, 12.0, ''),
 ('Quark 40 %', 250, 'g', 145, 11.0, ''), ('Kräuterquark', 100, 'g', 120, 9.0, ''), ('Frischkäse natur', 30, 'g', 250, 5.5, ''),
 ('Frischkäse light', 30, 'g', 150, 8.0, ''), ('Körniger Frischkäse light', 200, 'g', 70, 12.0, ''), ('Ricotta', 100, 'g', 150, 9.0, ''),
 ('Mascarpone', 30, 'g', 420, 4.6, ''), ('Emmentaler', 30, 'g', 380, 28.0, '1 Scheibe'), ('Bergkäse', 30, 'g', 400, 28.0, ''),
 ('Edamer', 30, 'g', 330, 26.0, '1 Scheibe'), ('Tilsiter', 30, 'g', 360, 26.0, ''), ('Butterkäse', 30, 'g', 340, 21.0, ''),
 ('Cheddar', 30, 'g', 400, 25.0, ''), ('Camembert', 40, 'g', 290, 21.0, ''), ('Brie', 40, 'g', 330, 21.0, ''),
 ('Harzer Käse', 100, 'g', 115, 29.0, ''), ('Mozzarella di Bufala', 125, 'g', 260, 17.0, ''), ('Burrata', 125, 'g', 300, 13.0, ''),
 ('Hirtenkäse', 50, 'g', 260, 17.0, ''), ('Grana Padano', 20, 'g', 390, 33.0, ''), ('Pecorino', 20, 'g', 390, 26.0, ''),
 ('Ziegenkäse Rolle', 40, 'g', 300, 18.0, ''), ('Raclettekäse', 100, 'g', 350, 23.0, ''), ('Scheibletten-Käse', 20, 'g', 280, 14.0, '1 Scheibe'),
 ('Hüttenkäse light', 200, 'g', 70, 12.5, ''), ('Joghurt 0,1 %', 150, 'g', 37, 4.3, ''), ('Ayran', 250, 'ml', 35, 1.8, ''),
 ('Milchreis (Fertig)', 200, 'g', 110, 3.2, '1 Becher'), ('Pudding Vanille', 125, 'g', 105, 3.0, '1 Becher'), ('Sprühsahne', 20, 'g', 260, 2.0, ''),
 ('Kaffeesahne 10 %', 20, 'ml', 120, 3.1, ''), ('Ghee', 10, 'g', 900, 0.3, ''), ('Margarine', 10, 'g', 720, 0.2, ''),
 ('Kondensmilch 7,5 %', 20, 'ml', 130, 6.5, ''), ('Halbfettbutter', 10, 'g', 360, 0.5, ''),
]

G['prot'] = [  # Eiweiß, ergänzt die bestehende Gruppe
 ('Ei', 60, 'g', 137, 11.9, '1 Stück'), ('Eiklar', 100, 'g', 48, 11.0, ''), ('Rote Linsen gekocht', 150, 'g', 116, 9.0, ''),
 ('Belugalinsen (60 g roh)', 60, 'g', 340, 25.0, ''), ('Schwarze Bohnen (½ Dose)', 120, 'g', 95, 7.0, ''), ('Kichererbsen trocken', 60, 'g', 330, 19.0, ''),
 ('Lupinen-Filets', 100, 'g', 200, 20.0, ''), ('Sojabohnen gekocht', 150, 'g', 141, 12.4, ''), ('Seidentofu', 200, 'g', 55, 5.5, ''),
 ('Tofu geräuchert mit Mandeln', 200, 'g', 230, 18.0, ''), ('Veggie-Burger-Patty', 113, 'g', 240, 17.0, '1 Stück'), ('Veggie-Hack (TK)', 125, 'g', 190, 18.0, ''),
 ('Veggie-Nuggets', 100, 'g', 220, 14.0, ''), ('Falafel', 100, 'g', 250, 8.0, '4 Stück'), ('Sojaschnetzel trocken', 50, 'g', 340, 50.0, ''),
 ('Erbsenprotein-Hack', 125, 'g', 170, 19.0, ''), ('Hähnchenschenkel ohne Haut', 150, 'g', 120, 19.5, ''), ('Hähnchenbrust geräuchert', 50, 'g', 110, 22.0, ''),
 ('Putenschnitzel', 150, 'g', 105, 23.0, ''), ('Putenhack', 125, 'g', 150, 20.0, ''), ('Rindersteak (Rumpsteak)', 200, 'g', 130, 22.0, ''),
 ('Rinderhack mager 5 %', 125, 'g', 130, 21.0, ''), ('Schweineschnitzel', 150, 'g', 108, 22.0, ''), ('Schweinehack', 125, 'g', 260, 17.0, ''),
 ('Gemischtes Hack', 125, 'g', 240, 19.0, ''), ('Lammfilet', 150, 'g', 115, 20.0, ''), ('Kalbsschnitzel', 150, 'g', 105, 21.0, ''),
 ('Hirschgulasch', 150, 'g', 120, 21.0, ''), ('Bratwurst', 100, 'g', 300, 13.0, '1 Stück'), ('Wiener Würstchen', 50, 'g', 280, 13.0, '1 Paar = 100 g'),
 ('Salami', 20, 'g', 380, 22.0, ''), ('Kochschinken light', 50, 'g', 90, 20.0, ''), ('Schwarzwälder Schinken', 20, 'g', 260, 26.0, ''),
 ('Bacon', 30, 'g', 400, 14.0, ''), ('Putenaufschnitt', 50, 'g', 100, 20.0, ''), ('Corned Beef', 50, 'g', 140, 21.0, ''),
 ('Pangasius', 150, 'g', 90, 15.0, ''), ('Seelachs', 150, 'g', 80, 18.0, ''), ('Alaska-Seelachs TK', 150, 'g', 76, 17.0, ''),
 ('Thunfischsteak', 150, 'g', 110, 24.0, ''), ('Makrele geräuchert', 100, 'g', 230, 19.0, ''), ('Hering in Tomatensauce', 100, 'g', 180, 14.0, ''),
 ('Matjes', 100, 'g', 250, 16.0, ''), ('Zander', 150, 'g', 84, 19.0, ''), ('Dorade', 150, 'g', 120, 20.0, ''),
 ('Wolfsbarsch', 150, 'g', 100, 19.0, ''), ('Tintenfischringe', 150, 'g', 80, 16.0, ''), ('Muscheln (ohne Schale)', 150, 'g', 85, 12.0, ''),
 ('Lachs TK', 125, 'g', 200, 20.0, ''), ('Fischstäbchen', 150, 'g', 200, 12.0, '5 Stück'), ('Thunfisch in Öl (abgetropft)', 100, 'g', 200, 25.0, ''),
 ('Proteinriegel', 60, 'g', 350, 33.0, '1 Stück'), ('Veganes Proteinpulver', 30, 'g', 380, 75.0, ''), ('Clear Whey', 25, 'g', 360, 85.0, ''),
 ('Casein', 30, 'g', 360, 80.0, ''), ('Hanfsamen geschält', 20, 'g', 590, 31.0, ''), ('Linsennudeln (80 g)', 80, 'g', 340, 25.0, ''),
 ('Kichererbsennudeln (80 g)', 80, 'g', 350, 21.0, ''), ('Edamamenudeln (80 g)', 80, 'g', 340, 44.0, ''),
]

G['base'] = [
 ('Basmatireis', 60, 'g', 350, 8.0, 'roh'), ('Vollkornreis', 60, 'g', 350, 7.5, 'roh'), ('Jasminreis', 60, 'g', 350, 7.0, 'roh'),
 ('Risottoreis', 60, 'g', 350, 7.0, 'roh'), ('Wildreis-Mischung', 60, 'g', 355, 9.0, 'roh'), ('Reis gekocht', 150, 'g', 130, 2.7, ''),
 ('Spaghetti', 80, 'g', 355, 12.5, 'roh'), ('Penne', 80, 'g', 355, 12.5, 'roh'), ('Dinkelnudeln', 80, 'g', 350, 14.0, 'roh'),
 ('Eiernudeln', 80, 'g', 380, 14.0, 'roh'), ('Lasagneplatten', 80, 'g', 355, 12.5, 'roh'), ('Glasnudeln', 60, 'g', 350, 0.2, 'roh'),
 ('Udon-Nudeln (frisch)', 200, 'g', 130, 4.0, ''), ('Mie-Nudeln', 60, 'g', 370, 12.0, 'roh'), ('Soba-Nudeln', 80, 'g', 340, 14.0, 'roh'),
 ('Ravioli frisch', 250, 'g', 240, 9.0, ''), ('Spätzle frisch', 200, 'g', 210, 7.5, ''), ('Schupfnudeln', 200, 'g', 160, 4.0, ''),
 ('Kartoffelpüree', 200, 'g', 90, 2.0, ''), ('Pellkartoffeln', 200, 'g', 70, 2.0, ''), ('Bratkartoffeln', 200, 'g', 140, 2.5, ''),
 ('Pommes (Ofen)', 150, 'g', 160, 2.5, ''), ('Kartoffelknödel', 150, 'g', 120, 2.2, '2 Stück'), ('Semmelknödel', 150, 'g', 190, 6.5, '2 Stück'),
 ('Rösti', 150, 'g', 160, 2.5, ''), ('Kartoffelpuffer', 150, 'g', 200, 3.0, '2 Stück'), ('Dinkelflocken', 50, 'g', 350, 13.0, ''),
 ('Haferkleie', 30, 'g', 330, 17.0, ''), ('Müsli ohne Zucker', 60, 'g', 360, 10.0, ''), ('Cornflakes', 30, 'g', 375, 7.0, ''),
 ('Porridge-Mix', 60, 'g', 370, 13.0, ''), ('Buchweizen', 60, 'g', 340, 10.0, 'roh'), ('Grünkern', 60, 'g', 330, 11.0, 'roh'),
 ('Amaranth', 60, 'g', 370, 14.0, 'roh'), ('Gerstengraupen', 60, 'g', 350, 10.0, 'roh'), ('Freekeh', 60, 'g', 340, 13.0, 'roh'),
 ('Vollkornbrot', 100, 'g', 220, 7.0, '2 Scheiben'), ('Roggenbrot', 100, 'g', 210, 6.5, '2 Scheiben'), ('Dinkelbrot', 100, 'g', 240, 8.5, '2 Scheiben'),
 ('Pumpernickel', 50, 'g', 190, 5.5, '1 Scheibe'), ('Eiweißbrot', 50, 'g', 260, 22.0, '1 Scheibe'), ('Ciabatta', 80, 'g', 260, 8.5, ''),
 ('Baguette', 80, 'g', 260, 8.5, ''), ('Vollkornbrötchen', 70, 'g', 230, 9.0, '1 Stück'), ('Körnerbrötchen', 75, 'g', 280, 10.0, '1 Stück'),
 ('Croissant', 60, 'g', 410, 8.0, '1 Stück'), ('Bagel', 90, 'g', 260, 10.0, '1 Stück'), ('Toastbrot hell', 50, 'g', 260, 8.0, '2 Scheiben'),
 ('Burger-Bun', 70, 'g', 270, 9.0, '1 Stück'), ('Tortilla Weizen', 60, 'g', 300, 8.5, '1 Stück'), ('Naan', 90, 'g', 290, 9.0, '1 Stück'),
 ('Reiswaffeln', 20, 'g', 385, 8.0, '2 Stück'), ('Maiswaffeln', 20, 'g', 380, 8.0, '2 Stück'), ('Zwieback', 20, 'g', 390, 10.0, '2 Stück'),
 ('Pizzateig', 125, 'g', 260, 7.5, ''), ('Blätterteig', 50, 'g', 390, 5.5, ''), ('Mehl (Weizen 405)', 30, 'g', 345, 10.0, ''),
 ('Dinkelvollkornmehl', 30, 'g', 330, 13.0, ''), ('Speisestärke', 10, 'g', 350, 0.4, ''), ('Paniermehl', 20, 'g', 360, 11.0, ''),
]

G['nuss'] = [  # Nüsse & Samen
 ('Mandeln', 30, 'g', 600, 21.0, ''), ('Walnüsse', 30, 'g', 660, 15.0, ''), ('Haselnüsse', 30, 'g', 640, 15.0, ''),
 ('Cashews', 30, 'g', 570, 18.0, ''), ('Erdnüsse geröstet', 30, 'g', 590, 25.0, ''), ('Pistazien', 30, 'g', 580, 20.0, ''),
 ('Paranüsse', 20, 'g', 670, 14.0, ''), ('Macadamia', 20, 'g', 720, 8.0, ''), ('Pekannüsse', 20, 'g', 700, 9.0, ''),
 ('Pinienkerne', 15, 'g', 670, 14.0, ''), ('Sonnenblumenkerne', 20, 'g', 590, 21.0, ''), ('Studentenfutter', 30, 'g', 480, 13.0, ''),
 ('Nussmix ungesalzen', 30, 'g', 620, 18.0, ''), ('Mandelmus', 15, 'g', 620, 24.0, ''), ('Cashewmus', 15, 'g', 600, 19.0, ''),
 ('Haselnussmus', 15, 'g', 650, 15.0, ''), ('Erdnussbutter crunchy', 15, 'g', 600, 26.0, ''), ('Gemahlene Mandeln', 20, 'g', 600, 21.0, ''),
 ('Mandelblättchen', 10, 'g', 600, 21.0, ''), ('Kokosmus', 15, 'g', 690, 7.0, ''), ('Flohsamenschalen', 10, 'g', 200, 2.0, ''),
 ('Leinsamen geschrotet', 15, 'g', 520, 22.0, ''), ('Chiasamen-Pudding (Fertig)', 120, 'g', 110, 3.5, ''), ('Erdnussmehl entölt', 20, 'g', 390, 50.0, ''),
 ('Sesam geröstet', 10, 'g', 600, 18.0, ''),
]

G['extra'] = [  # Soße & Extras, Essig, Öle
 ('Weißweinessig', 15, 'ml', 20, 0.0, '1 EL'), ('Rotweinessig', 15, 'ml', 20, 0.0, '1 EL'), ('Apfelessig', 15, 'ml', 20, 0.0, '1 EL'),
 ('Branntweinessig', 15, 'ml', 18, 0.0, '1 EL'), ('Reisessig', 15, 'ml', 20, 0.0, '1 EL'), ('Balsamico bianco', 15, 'ml', 60, 0.0, '1 EL'),
 ('Balsamico-Creme', 15, 'ml', 180, 0.5, '1 EL'), ('Kräuteressig', 15, 'ml', 20, 0.0, '1 EL'), ('Himbeeressig', 15, 'ml', 25, 0.0, '1 EL'),
 ('Leinöl', 10, 'ml', 820, 0.0, '1 EL'), ('Sesamöl', 10, 'ml', 820, 0.0, '1 EL'), ('Walnussöl', 10, 'ml', 820, 0.0, '1 EL'),
 ('Kokosöl', 10, 'g', 900, 0.0, '1 EL'), ('Sonnenblumenöl', 10, 'ml', 820, 0.0, '1 EL'), ('Kürbiskernöl', 10, 'ml', 820, 0.0, '1 EL'),
 ('Salatdressing French', 30, 'ml', 300, 0.5, '2 EL'), ('Joghurtdressing', 30, 'ml', 150, 2.0, '2 EL'), ('Vinaigrette (Essig-Öl)', 30, 'ml', 280, 0.0, '2 EL'),
 ('Remoulade', 15, 'g', 500, 0.8, '1 EL'), ('Mayonnaise light', 15, 'g', 280, 0.8, '1 EL'), ('Senf mittelscharf', 10, 'g', 90, 6.0, '1 TL'),
 ('Dijon-Senf', 10, 'g', 150, 7.0, '1 TL'), ('Süßer Senf', 10, 'g', 150, 4.0, '1 TL'), ('Meerrettich', 10, 'g', 70, 2.5, '1 TL'),
 ('Currypaste rot', 15, 'g', 120, 2.5, '1 EL'), ('Harissa', 10, 'g', 100, 2.0, '1 TL'), ('Sriracha', 10, 'g', 100, 1.5, '1 TL'),
 ('Teriyaki-Sauce', 15, 'ml', 90, 4.0, '1 EL'), ('Hoisin-Sauce', 15, 'g', 220, 3.0, '1 EL'), ('Fischsauce', 10, 'ml', 35, 5.0, '1 TL'),
 ('Miso-Paste', 15, 'g', 200, 12.0, '1 EL'), ('Gemüsebrühe (Pulver)', 5, 'g', 200, 8.0, '1 TL'), ('Tomatenketchup zuckerreduziert', 15, 'g', 60, 1.5, '1 EL'),
 ('Hollandaise', 50, 'ml', 300, 1.5, ''), ('Bratensoße', 100, 'ml', 50, 1.0, ''), ('Pesto rosso', 15, 'g', 380, 4.5, '1 EL'),
 ('Tomatensauce Basilikum (Glas)', 125, 'g', 60, 1.6, ''), ('Kokosmilch (100 ml)', 100, 'ml', 180, 1.6, ''), ('Pflanzliche Kochsahne', 50, 'ml', 150, 0.8, ''),
 ('Kochsahne 15 %', 50, 'ml', 160, 3.0, ''), ('Ahornsirup', 10, 'ml', 260, 0.0, '1 TL'), ('Agavendicksaft', 10, 'ml', 310, 0.0, '1 TL'),
 ('Zucker', 5, 'g', 400, 0.0, '1 TL'), ('Marmelade', 20, 'g', 250, 0.4, '1 EL'), ('Nutella', 15, 'g', 540, 6.0, '1 EL'),
 ('Hummus Paprika', 50, 'g', 280, 6.0, ''), ('Baba Ganoush', 50, 'g', 150, 2.5, ''), ('Kräuterbutter', 10, 'g', 700, 0.5, ''),
]

G['herb'] = [  # Kräuter & Gewürze, kaum Kalorien
 ('Petersilie', 10, 'g', 50, 4.0, ''), ('Schnittlauch', 10, 'g', 30, 3.3, ''), ('Basilikum', 10, 'g', 40, 3.2, ''),
 ('Koriander', 10, 'g', 25, 2.1, ''), ('Dill', 10, 'g', 43, 3.5, ''), ('Minze', 10, 'g', 50, 3.8, ''),
 ('Rosmarin', 2, 'g', 130, 3.3, ''), ('Thymian', 2, 'g', 100, 5.6, ''), ('Oregano getrocknet', 2, 'g', 270, 9.0, ''),
 ('Paprikapulver', 3, 'g', 290, 14.0, '1 TL'), ('Currypulver', 3, 'g', 330, 14.0, '1 TL'), ('Kreuzkümmel', 3, 'g', 375, 18.0, '1 TL'),
 ('Kurkuma', 3, 'g', 350, 10.0, '1 TL'), ('Zimt', 3, 'g', 250, 4.0, '1 TL'), ('Hefeflocken', 10, 'g', 340, 50.0, '2 EL'),
 ('Pfeffer & Salz', 2, 'g', 0, 0.0, ''), ('Chiliflocken', 1, 'g', 320, 12.0, ''), ('Knoblauchpulver', 2, 'g', 330, 17.0, ''),
 ('Italienische Kräuter TK', 10, 'g', 40, 3.0, ''), ('Garam Masala', 3, 'g', 380, 14.0, '1 TL'), ('Vanille / Vanillezucker', 4, 'g', 390, 0.0, '1 TL'),
 ('Gemüsebrühe (Würfel, 500 ml)', 500, 'ml', 3, 0.1, ''), ('Zitronenschale', 3, 'g', 47, 1.5, ''),
]

G['drink'] = [  # Getränke
 ('Kaffee schwarz', 200, 'ml', 2, 0.2, '1 Tasse'), ('Espresso', 30, 'ml', 3, 0.1, ''), ('Cappuccino mit Vollmilch', 200, 'ml', 40, 2.2, ''),
 ('Latte mit Oatly', 300, 'ml', 35, 0.8, ''), ('Cappuccino mit Oatly', 200, 'ml', 30, 0.6, ''), ('Tee ungesüßt', 250, 'ml', 1, 0.0, ''),
 ('Kakao mit Milch 1,5 %', 250, 'ml', 70, 3.4, ''), ('Orangensaft', 200, 'ml', 45, 0.7, ''), ('Apfelsaft', 200, 'ml', 46, 0.1, ''),
 ('Apfelschorle', 330, 'ml', 24, 0.1, ''), ('Multivitaminsaft', 200, 'ml', 50, 0.3, ''), ('Smoothie', 250, 'ml', 55, 0.6, ''),
 ('Cola', 330, 'ml', 42, 0.0, '1 Dose'), ('Cola Zero', 330, 'ml', 0, 0.0, '1 Dose'), ('Limonade', 330, 'ml', 40, 0.0, ''),
 ('Eistee', 330, 'ml', 30, 0.0, ''), ('Energydrink', 250, 'ml', 45, 0.0, '1 Dose'), ('Energydrink zuckerfrei', 250, 'ml', 3, 0.0, '1 Dose'),
 ('Bier', 500, 'ml', 43, 0.5, ''), ('Alkoholfreies Bier', 500, 'ml', 26, 0.4, ''), ('Radler', 500, 'ml', 38, 0.3, ''),
 ('Weißwein', 150, 'ml', 70, 0.1, ''), ('Rotwein', 150, 'ml', 75, 0.1, ''), ('Sekt', 100, 'ml', 85, 0.2, ''),
 ('Aperol Spritz', 200, 'ml', 70, 0.0, ''), ('Gin Tonic', 250, 'ml', 70, 0.0, ''), ('Proteinshake mit Wasser (30 g Whey)', 330, 'ml', 35, 7.0, ''),
 ('Proteindrink (Fertig)', 330, 'ml', 50, 7.5, '1 Flasche'), ('Sojadrink ungesüßt', 250, 'ml', 33, 3.3, ''), ('Haferdrink Barista', 250, 'ml', 58, 1.0, ''),
 ('Kokoswasser', 330, 'ml', 18, 0.2, ''), ('Kombucha', 330, 'ml', 15, 0.0, ''), ('Mineralwasser', 500, 'ml', 0, 0.0, ''),
]

G['snack'] = [  # Snacks & Süßes
 ('Vollmilchschokolade', 25, 'g', 540, 7.0, ''), ('Zartbitter 85 %', 20, 'g', 590, 10.0, ''), ('Schokoriegel', 50, 'g', 480, 5.0, '1 Stück'),
 ('Gummibärchen', 25, 'g', 340, 7.0, ''), ('Kekse (Butterkeks)', 25, 'g', 440, 7.5, '3 Stück'), ('Schokokekse', 30, 'g', 490, 6.0, '2 Stück'),
 ('Müsliriegel', 25, 'g', 400, 6.0, '1 Stück'), ('Reiswaffel mit Schokolade', 17, 'g', 480, 7.0, '1 Stück'), ('Chips', 30, 'g', 535, 6.0, ''),
 ('Erdnussflips', 30, 'g', 520, 13.0, ''), ('Salzstangen', 30, 'g', 380, 10.0, ''), ('Popcorn gesalzen', 30, 'g', 480, 9.0, ''),
 ('Tortilla-Chips', 30, 'g', 490, 7.0, ''), ('Speiseeis (Kugel)', 50, 'g', 200, 3.5, '1 Kugel'), ('Magnum-Eis', 80, 'g', 300, 4.0, '1 Stück'),
 ('Proteineis', 100, 'g', 130, 8.0, ''), ('Käsekuchen', 120, 'g', 230, 7.0, '1 Stück'), ('Apfelkuchen', 120, 'g', 240, 3.0, '1 Stück'),
 ('Rührkuchen', 80, 'g', 400, 5.5, '1 Stück'), ('Berliner / Krapfen', 70, 'g', 360, 6.0, '1 Stück'), ('Zimtschnecke', 90, 'g', 380, 7.0, '1 Stück'),
 ('Brownie', 60, 'g', 440, 5.0, '1 Stück'), ('Muffin', 90, 'g', 400, 6.0, '1 Stück'), ('Lebkuchen', 40, 'g', 380, 5.5, '1 Stück'),
 ('Spekulatius', 20, 'g', 470, 6.0, '3 Stück'), ('Dominosteine', 30, 'g', 400, 4.0, '3 Stück'), ('Stollen', 60, 'g', 400, 6.0, '1 Scheibe'),
 ('Plätzchen', 30, 'g', 480, 5.5, '3 Stück'), ('Marzipan', 20, 'g', 470, 8.0, ''), ('Fruchtgummi vegan', 25, 'g', 330, 0.5, ''),
 ('Waffel', 60, 'g', 330, 6.0, '1 Stück'), ('Pfannkuchen', 120, 'g', 200, 7.0, '1 Stück'), ('Kaiserschmarrn', 250, 'g', 210, 7.0, ''),
 ('Grießbrei', 250, 'g', 100, 4.0, ''), ('Proteinchips', 30, 'g', 400, 40.0, ''), ('Protein-Cookie', 75, 'g', 380, 22.0, '1 Stück'),
 ('Edamame gesalzen (Snack)', 100, 'g', 120, 11.0, ''), ('Laugenstange mit Butter', 100, 'g', 330, 8.0, ''), ('Brezel mit Butter', 100, 'g', 320, 8.0, ''),
]

G['ff'] = [  # Fertig & Tiefkühl
 ('Tiefkühlpizza Margherita', 350, 'g', 230, 9.5, '1 Stück'), ('Steinofenpizza Salami', 350, 'g', 260, 11.0, '1 Stück'), ('Proteinpizza', 330, 'g', 190, 16.0, '1 Stück'),
 ('Flammkuchen TK', 260, 'g', 240, 7.0, '1 Stück'), ('Lasagne TK', 400, 'g', 140, 7.0, '1 Packung'), ('Gemüse-Lasagne TK', 400, 'g', 120, 5.0, '1 Packung'),
 ('Frühlingsrollen TK', 100, 'g', 220, 5.0, '4 Stück'), ('Gyoza TK', 150, 'g', 190, 7.0, ''), ('Fertig-Curry (Glas) mit Reis', 400, 'g', 120, 3.5, ''),
 ('Tütensuppe Asia-Nudeln', 70, 'g', 450, 9.0, '1 Packung'), ('Linseneintopf (Dose)', 400, 'g', 85, 5.0, ''), ('Erbseneintopf (Dose)', 400, 'g', 80, 5.0, ''),
 ('Chili con Carne (Dose)', 400, 'g', 100, 7.0, ''), ('Ravioli (Dose)', 400, 'g', 85, 3.0, ''), ('Tomatensuppe', 300, 'ml', 50, 1.2, ''),
 ('Kürbissuppe', 300, 'ml', 55, 1.0, ''), ('Rahmgemüse TK', 250, 'g', 70, 2.5, ''), ('Backcamembert', 75, 'g', 280, 15.0, '1 Stück'),
 ('Kroketten', 150, 'g', 180, 3.0, ''), ('Kartoffelwedges', 150, 'g', 150, 2.5, ''), ('Rahmspinat mit Ei', 250, 'g', 75, 5.0, ''),
 ('Wrap belegt (Bäcker)', 200, 'g', 220, 9.0, '1 Stück'), ('Belegtes Brötchen Käse', 150, 'g', 270, 12.0, '1 Stück'), ('Sandwich Thunfisch', 180, 'g', 230, 11.0, '1 Stück'),
 ('Sushi (8 Stück Maki)', 200, 'g', 150, 4.5, ''), ('Onigiri', 110, 'g', 170, 4.0, '1 Stück'), ('Salat-Bowl Fertig', 300, 'g', 120, 5.0, ''),
 ('Overnight Oats Fertig', 250, 'g', 140, 5.5, ''), ('Protein-Overnight-Oats', 250, 'g', 140, 10.0, ''), ('Fertig-Porridge Becher', 70, 'g', 370, 12.0, '1 Becher'),
]

TITLES = {'obst': 'Obst', 'milk': 'Milch & Käse', 'nuss': 'Nüsse & Samen', 'herb': 'Kräuter & Gewürze', 'drink': 'Getränke', 'snack': 'Snacks & Süßes', 'ff': 'Fertig & Tiefkühl'}

def item(n, amt, u, k100, p100, extra):
    k = round(k100 * amt / 100); p = round(p100 * amt / 100, 1)
    p = int(p) if p == int(p) else p
    if p >= 3: p = round(p)
    lab = f"{extra}, {amt} {u}" if extra else f"{amt} {u}"
    return [f"{n} ({lab})", k, p]

if __name__ == '__main__':
    out = {g: [item(*x) for x in L] for g, L in G.items()}
    json.dump({'groups': out, 'titles': TITLES}, sys.stdout, ensure_ascii=False)

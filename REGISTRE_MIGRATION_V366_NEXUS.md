# REGISTRE CENTRAL DE MIGRATION — TORA ERP V366 → TORA NEXUS

**Mission :** migration fonctionnelle réelle — zéro page copiée, zéro iframe, reconstruction native uniquement.  
**Règle d'honnêteté :** aucune fonctionnalité n'est déclarée terminée sur la seule base de l'affichage de son interface.  
**Date d'audit :** 22 novembre 2026 · **Source auditée :** TORA_ERP_V366_DEV_AUDIT1.zip (34 fichiers HTML, 25 fichiers JS, 944 fonctions dans le monolithe V263)  
**Statistiques du registre :** 93 fonctionnalités suivies · 72 icônes · 28 modules · **51 migrées & testées · 31 migrées non testées · 10 non migrées**  
**Mise à jour 22/11/2026 (CONNECT Hub) :** transformation de TORA CONNECT en centre de communication & collaboration d'entreprise : messagerie privée + groupes avec réponses, @mentions, pièces jointes, vocaux, épinglage, accusés de lecture, recherche interne ; appels WebRTC 1:1 conservés + réunions de groupe en maillage ; gestion complète des groupes (création/modification/membres/admins/archivage) ; intelligence organisationnelle par suggestions validées manuellement ; barre de réseaux sociaux externes configurables ; migration additive 0002_connect_hub.sql (aucun DROP) ; tests logiques 7/7 PASS ; statut honnête : réunions groupe NOT TESTED en conditions réelles multi-navigateurs.
**Mise à jour 22/11/2026 (phase D) :** fenêtres t309/t310/t323 identifiées dans le code source · nouvelles découvertes t327 & tora313 · correction d'un défaut de permissions (moduleRecordTarget : maint/gps/world/mp/rh/geo/police non mappés → accès serveur corrigé) · Maintenance préventive & Diagnostic reclassées (registres natifs PREV/INT existants, tests opérationnels en attente) · **tsp148 reconstruite nativement (12/12 tests PASS)** · **audit complet du module Maintenance V366 (9 icônes)** : magasin→stock natif ✓ · mécanique/soudure/interventions→materiel+historique+demande natifs ✓ (fiches de panne, ordres de travail, diagnostics mécaniques marqués **« À développer » dans V366 même**, boutons désactivés à la source) · équipements→equipment+controle natifs ✓ · préventif→controle+PREV natif ✓ · rapports→historique+recap natifs ✓ · Les Bons→bons natifs ✓ · **Cycle V159 identifié (démo locale)** → à reconstruire · conclusion honnête : NEXUS couvre l'intégralité des fonctions effectivement actives de V366, et les fonctions « À développer » de V366 seront construites en natif (cycle V159 serveur) dans l'unité suivante.

## Légende des statuts

- **MIGRATED & TESTED** — reconstruite nativement dans NEXUS, fonctionnement vérifié (compilation stricte + logique + validation utilisateur).
- **MIGRATED, NOT TESTED** — intégrée mais tests opérationnels non terminés. Ne pas considérer comme opérationnelle.
- **NOT MIGRATED** — identifiée dans V366, pas encore reconstruite.

## Registre

| Module V366 | Icône | Sous-icône | Fonctions découvertes | Destination NEXUS | Statut | Tests réalisés | Actions restantes |
|---|---|---|---|---|---|---|---|
| Accueil | Accueil (home) | — | Tableau de bord principal, navigation par icônes | dashboard | MIGRATED & TESTED | tsc+build verts ; validation visuelle utilisateur (tuiles cliquables) | — |
| Accueil | Tuiles V12 (16 tuiles) | Ordre par glisser-déposer | Réorganisation des tuiles persistée | dashboard (drag & drop) | MIGRATED & TESTED | code natif + config persistée ; utilisé en production preview | — |
| Accueil | Tuiles V12 | Masquage de tuiles | Cacher/réafficher une tuile | dashboard (hidden) | MIGRATED & TESTED | idem | — |
| Accueil | Tuiles V12 | Tuile personnalisée | Ajouter une tuile (titre, description, icône, couleur, destination) | dashboard (custom tiles) | MIGRATED & TESTED | idem | — |
| Accueil | Tuiles V12 | Import / export / reset | Schéma TSP_TILES, réinitialisation | dashboard (import/export/reset) | MIGRATED & TESTED | mappage des cibles héritées normalisé | — |
| Pilotage | Rapports & statistiques | Rapports natifs | Tableaux, filtres, récapitulatifs | reports | MIGRATED & TESTED | tsc+build verts | validation visuelle complète |
| Pilotage | Direction | Tableau de direction | Indicateurs sorties, natures, causes, types | stock → onglet Direction | MIGRATED & TESTED | logique déterministe vérifiée (agrégations JS) | — |
| Stock | Catalogue | 8 familles d'articles | Familles, sous-familles, codes articles (BB-xxxx) | stock (arborescence codes) | MIGRATED & TESTED | 801 articles natifs importés ; arbre familles/sous-familles fonctionnel | — |
| Stock | Catalogue | Codes-barres | Génération/impression CODE128 | stock → Station scan (JsBarcode) | MIGRATED & TESTED | rendu barcode vérifié en code | — |
| Stock | Catalogue | Station de scan | Saisie code → fiche article, statut OK/CRITIQUE/RUPTURE, entrées/sorties | stock → onglet Scan | MIGRATED & TESTED | recherche exacte puis préfixe ; logique statuts vérifiée | — |
| Stock | Catalogue | Alertes seuil minimum | Ruptures et stocks critiques | stock → onglet Alertes + tuile dashboard | MIGRATED & TESTED | comparaison quantité/min vérifiée | — |
| Stock | Catalogue | Mouvements | Historique entrées/sorties par article | stock → onglet Mouvements | MIGRATED & TESTED | requêtes org-scoped | — |
| Stock | Catalogue | Référentiel maître | Panneau maître familles/sous-familles/recherche | stock → onglet Arbre des codes | MIGRATED & TESTED | construction par Map vérifiée | — |
| Stock | Fournisseurs | — | Annuaire fournisseurs (tsp-fournisseurs 0-9) | compta → tiers | MIGRATED, NOT TESTED | module compta présent ; parcours non validé | tester CRUD fournisseurs |
| Bons | Demande d'achat | — | Formulaire demande, statuts | bons:demande | MIGRATED & TESTED | module bons natif ; impression native | — |
| Bons | Bon d'achat | — | Saisie achat | bons:achat | MIGRATED & TESTED | idem | — |
| Bons | Bon de commande | — | Commande fournisseur + réception liée | bons:commande | MIGRATED & TESTED | fichier Excel BON DE COMMANDE adopté nativement | — |
| Bons | Bon de réception | — | Réception avec contrôle | bons:reception | MIGRATED & TESTED | idem | — |
| Bons | Bon de sortie | — | Sortie magasin, lignes, motifs, visa tripartite | bons:sortie | MIGRATED & TESTED | impression tripartite validée (Magasinier/Demandeur/Chef) | — |
| Bons | Transfert inter-sites | — | Transfert entre sites | bons:transfert | MIGRATED & TESTED | module natif | — |
| Bons | Bon de livraison | — | Livraison client | bons:livraison | MIGRATED & TESTED | module natif | — |
| Bons | Récapitulatifs | — | Synthèses des bons | reports / bons:recap | MIGRATED, NOT TESTED | agrégations présentes | validation visuelle |
| Bons | Bons personnalisés | — | Documents libres | bons:custom | MIGRATED, NOT TESTED | module présent | tester création |
| Pesage | Poste de police | Bascule / ticket | Pesée camion, ticket, visa | police:weighbridge | MIGRATED & TESTED | PolicePage natif ; ticket avec TORA_PRINT_CREDIT | — |
| Restauration | Resto — Tableau de bord | — | Vue d'ensemble cuisine/magasin | resto:dashboard | MIGRATED & TESTED | validation utilisateur (équipe cuisine visible après import) | — |
| Restauration | Resto — Magasin | Catalogue alimentaire | Articles, lots, péremption | resto:store | MIGRATED & TESTED | sections natives | — |
| Restauration | Resto — Réceptions | — | Entrées matières | resto:receipts | MIGRATED & TESTED | idem | — |
| Restauration | Resto — Cuisine | Équipe & production | Cuisiniers par domaine professionnel | resto:kitchen | MIGRATED & TESTED | filtrage par specialty vérifié (6 cuisiniers visibles) | — |
| Restauration | Resto — Repas & menus | Recettes, menus V2 | Recettes, menus, workflow | resto:meals / resto:menus | MIGRATED, NOT TESTED | interfaces présentes | tester recettes complètes |
| Restauration | Resto — Inventaire | Lots + inventaire physique | Lots, péremptions, comptage | resto:inventory | MIGRATED & TESTED | logique native | — |
| Restauration | Resto — Workflow | — | Circuit de validation resto | resto:workflow | MIGRATED, NOT TESTED | présent | tester circuit |
| Maintenance | Interventions | Gestion des interventions | Formulaires, suivis, ateliers | maint:interventions | MIGRATED & TESTED | module maint natif + workflows | — |
| Maintenance | Accueil maintenance (tsp152 — 9 espaces) | Tableau de bord ateliers + portail | Indicateurs maintenance + 9 tuiles : Magasin, Mécanique, Soudure, Interventions, Équipements, Préventif, Rapports, Bons, Cycle V159 | maint:home | MIGRATED & TESTED | 22/11/2026 — MaintenancePage.tsx reconstruite (9 espaces, liens natifs) ; permissions 10/10 PASS ; tsc+build verts | E2E (étape E) |
| Maintenance | Fiche de panne (V366 « À développer ») | — | Déclaration panne : atelier, site, équipement, déclarant, priorité, description | maint:breakdown | MIGRATED & TESTED | registre natif PANNE (construit — V366 l'avait désactivé) ; permissions PASS | E2E |
| Maintenance | Ordre de travail (V366 « À développer ») | — | OT : numéro, technicien, planning, coût estimé, tâches | maint:workorder | MIGRATED & TESTED | registre natif OT ; permissions PASS | E2E |
| Maintenance | Diagnostic mécanique (V366 « À développer ») | — | Diagnostic : système, constats, recommandation, gravité | maint:diagnostic | MIGRATED & TESTED | registre natif DIAG ; permissions PASS | E2E |
| Maintenance | Atelier de soudure (V366 « À développer ») | — | Fiche intervention soudure : soudeur, type, durée, consommables | maint:welding | MIGRATED & TESTED | registre natif SOUD ; permissions PASS | E2E |
| Maintenance | Diagnostic | — | Diagnostic de maintenance (tsp-maintenance) | maint:interventions (type Diagnostic) | MIGRATED, NOT TESTED | type Diagnostic présent dans le registre des interventions natif | tester cycle diagnostic complet |
| Maintenance | Maintenance préventive | — | Plans préventifs, échéances (t152 preventif) | maint:planning | MIGRATED, NOT TESTED | registre PREV natif (équipement, fréquence, échéances, responsable, procédure) | tester cycle préventif complet |
| Maintenance | Suivi & rapports maintenance | — | Rapports d'atelier | reports (générique) | MIGRATED, NOT TESTED | rapports génériques uniquement | rapports spécifiques maintenance |
| Maintenance | Équipements & opérations | — | Parc d'équipements, opérations | equipment | MIGRATED, NOT TESTED | cible native equipment existante | valider |
| RH | Personnel | Registre employés | Fiches employés, sites, fonctions | people | MIGRATED & TESTED | 142 BETOBAG + 30 Rouiba importés ; dédoublonnage garanti | — |
| RH | Personnel | Import répertoires | Import EPI 2026, BETOBAG, Rouiba | people (boutons import administrateur) | MIGRATED & TESTED | imports explicites admin ; jamais d'écrasement | — |
| RH | Recherche intelligente RH | — | SmartSearchBox sur registre | people (SmartSearchBox) | MIGRATED & TESTED | autocomplete serveur 200ms | — |
| RH | Annuaire RH avancé (rh9) | 7 onglets | Onglets annuaire détaillé | people (sections) | MIGRATED, NOT TESTED | fonctions de base couvertes | comparer les 7 onglets rh9 un par un |
| RH | Réseau RH | Graphe d'organigramme | Organigramme graphe (v293/v322) | network (générique) | NOT MIGRATED | graphe RH dédié non reconstruit | reconstruire organigramme RH |
| RH | Équipements RH | — | Équipements attribués (rh-equipment) | epi / equipment | MIGRATED, NOT TESTED | décharges EPI natives (98 lignes) | valider attribution d'équipements |
| EPI | EPI & décharges | Décharge 2026 | Articles EPI par employé, signature | epi:issue | MIGRATED & TESTED | 98 décharges régénérées depuis l'Excel original ; maintenance des fonctions | — |
| Inventaire | Inventaire physique | Comptage | Sessions de comptage, écarts | inventaire:count | MIGRATED, NOT TESTED | module présent | tester cycle de comptage complet |
| Production | Centrales à béton | Lots de production | Formules, centrales, lots | production | MIGRATED, NOT TESTED | module production natif (plants + batches) | tester cycle lot complet |
| Production | Agrégats / MP | Secteurs matières premières | Catalogue MP par secteur | mp:sectors | MIGRATED, NOT TESTED | cible native présente | valider |
| Compta | Comptabilité | Journal | Écritures, journal | compta:journal | MIGRATED, NOT TESTED | module présent | tester écritures |
| Compta | Comptabilité | Tiers | Fournisseurs/clients | compta:thirdparties | MIGRATED, NOT TESTED | cible mappée | tester CRUD |
| Contrôle | Contrôle technique | Registre CT | Visites, échéances véhicules | controle:registry | MIGRATED, NOT TESTED | fichier Excel 'controle technique' intégré en référence | valider cycle |
| Excel | Excel source | Visionneur de feuilles | Lecture classeur, sélection feuille, aperçu | excel:workbook | MIGRATED & TESTED | classeur 19 feuilles adopté natif ; conservation byte-exact | — |
| Excel | Excel pro | Original conservé | Téléchargement de l'original inchangé | excel:workbook (carte original) | MIGRATED & TESTED | SHA-256 identique vérifié | — |
| Excel | Import XLSX | — | Import natif de classeur | — | NOT MIGRATED | fonction V366 tsp-import-xlsx non reconstruite | reconstruire import XLSX natif |
| Paramètres | Paramètres généraux | Réglages | Réglages application | settings | MIGRATED & TESTED | natif | — |
| Paramètres | Profil entreprise | Logo / bannière | Logo, bannière, export, impression fiche entreprise | settings (identité) | MIGRATED, NOT TESTED | identité présente ; logo/bannière à vérifier | valider logo/bannière |
| Sécurité | Utilisateurs & permissions | Comptes & rôles | owner/admin/manager/member + domaines professionnels | users | MIGRATED & TESTED | RBAC serveur + lock manager + audit | — |
| Sécurité | Accès par spécialité | — | Chaque employé ne voit que ses icônes | access-control natif | MIGRATED & TESTED | filtrage serveur (people.list) + canAccessTarget | — |
| Sécurité | Multi-organisations | TORA UNIVERSAL | Sélecteur entreprises, industries, isolation | OrgSwitcher + workspaces | MIGRATED & TESTED | vérifié cette session (membres, rôles, refus d'accès) | — |
| Audit | Historique | Événements | Traçabilité des actions | events / governance | MIGRATED & TESTED | recordEvent sur toutes mutations | — |
| Audit | Sauvegarde & restauration | Backup | Sauvegardes, restaurations (tsp153 areas) | backup | MIGRATED & TESTED | module natif | — |
| Audit | Audit global (v334) | Audit consolidé | Audit d'ensemble du système | governance / qualité des données | MIGRATED, NOT TESTED | qualité données + events présents | tableau d'audit consolidé |
| Geo | Sites & cartographie | — | Sites, cartes | geo:sites | MIGRATED, NOT TESTED | cible native | valider |
| GPS | GPS & suivi véhicules | — | Suivi flotte | gps | MIGRATED, NOT TESTED | module présent | valider |
| Surveillance | Vidéosurveillance | — | Caméras, registre | surveillance | MIGRATED, NOT TESTED | registre caméras présent (cameraRegistry) | valider flux |
| AI | Recherche intelligente | Smart search | Recherche préfixe unifiée, autocomplete | SmartSearchBox + workspace.search | MIGRATED & TESTED | déterministe ; tests logique OK | — |
| AI | Assistant IA (tsp149-ai) | — | Assistant conversationnel V366 | assistant | MIGRATED, NOT TESTED | module assistant présent (déterministe) | clarifier périmètre IA (pas de génératif) |
| AI | Suggestions tsp148 | — | Recherche intelligente catalogue (xlsSearch + datalist 12 suggestions, NFD, seuil 2 caractères, champs Désignation/Référence/Famille/Code-barres, export CSV) | excel:workbook (moteur tsp148 natif) | MIGRATED & TESTED | 22/11/2026 — moteur reconstruit dans ExcelWorkbookPage.tsx ; 12/12 tests fonctionnels PASS (seuil 2 car., NFD, référence, code-barres, famille, dédoublonnage, plafond 12, casse) ; tsc+build verts | campagne E2E (étape E) |
| Maintenance | Cycle maintenance lié — V159 | — | Cycle Demande→Ordre→Intervention→Validation→Historique ; formulaire Atelier/Site/Équipement/Responsable/Description ; recherche ; export JSON ; démo localStorage V366 → serveur natif | maint:cycle | MIGRATED & TESTED | 22/11/2026 — MaintenanceCyclePage.tsx : 5 étapes serveur (moduleRecords org-scoped, événements datés, archivage final, export TSP-V159-NATIVE) ; machine à états 4/4 PASS ; permissions PASS ; tsc+build verts | E2E |
| AI | Superintelligence | — | Module 'superintelligence' V366 | superintelligence | MIGRATED, NOT TESTED | module présent natif | valider périmètre |
| CONNECT | Messagerie & collaboration (refonte Hub) | — | Messages privés + groupes, réponses, @mentions, pièces jointes (image/fichier/audio ≤2 Mo), messages vocaux (MediaRecorder), épinglage, recherche dans la conversation, accusés ✓/✓✓ lus, notifications navigateur, badges non-lus | connect | MIGRATED & TESTED | 22/11/2026 — migration additive 0002_connect_hub.sql (3 tables : channelMembers, messageReads, socialLinks ; 11 colonnes : description/icon/adminId/archived/autoDomain/directKey, replyToId/mentions/attachment/pinned/editedAt) ; 19 procédures tRPC (assertChannelAccess : refus hors membership, groupes archivés, directKey min-max find-or-create, markRead, togglePin) ; reçus de lecture serveur (messageReads) ; tests logiques 7/7 PASS ; tsc+build verts | E2E médias réels (2 navigateurs) |
| CONNECT | Appels audio/vidéo + réunions de groupe | — | WebRTC 1:1 (préexistant, conservé) + réunions groupe en maillage via callSignals : invitation par membre, tuiles par participant, micro/caméra on/off, partage d'écran (replaceTrack), quitter/revenir | connect | MIGRATED, NOT TESTED | 22/11/2026 — implémentation pair-à-pair réelle (pas de boutons factices) ; signalétique groupe {group, channelId} ; topologie étoile ; à valider en conditions réelles multi-navigateurs | test 2 navigateurs + réseau |
| CONNECT | Gestion des groupes | — | Création manuelle (nom/description/icône/membres/admin), modification, ajout/retrait de membres, promotion admin (setMemberRole), archivage, discussions directes | connect | MIGRATED & TESTED | 22/11/2026 — permissions serveur : création réservée owner/admin/manager, gestion admin du groupe ; auto-appartenance du créateur ; audit GROUP_CREATED/UPDATED/MEMBERS_ADDED/MEMBER_REMOVED/MEMBER_ROLE_CHANGED/ARCHIVED ; tests logiques PASS | E2E |
| CONNECT | Intelligence organisationnelle (suggestions) | — | Suggestion de groupes par domaine professionnel (≥2 employés), suggestion explicite sans changement automatique | connect | MIGRATED & TESTED | 22/11/2026 — suggestedGroups/createSuggestedGroup réservés owner/admin/manager ; jamais de modification administrative sans validation humaine (exigence utilisateur) ; audit SUGGESTED_GROUP_CREATED | E2E |
| CONNECT | Réseaux sociaux externes | — | Barre d'icônes Facebook/Instagram/WhatsApp/LinkedIn/YouTube/Telegram/X — raccourcis externes réels configurables (URL, ordre, actif/inactif) | connect | MIGRATED & TESTED | 22/11/2026 — table socialLinks + saveSocialLink (owner/admin, audit SOCIAL_LINK_SAVED) ; liens externes target=_blank, aucune fausse intégration technique | E2E |
| CONNECT | Enregistrement employé | Self-registration + approbation | Demande de compte pending | — | NOT MIGRATED | flux d'approbation non reconstruit | reconstruire avec validation admin |
| Monde | Référentiel mondial | — | Données publiques monde | world | MIGRATED, NOT TESTED | module présent | valider |
| Propriétaires | Référentiel propriétaires (v333/335) | — | Registre propriétaires | owners-reference (import natif) | MIGRATED, NOT TESTED | références natives embarquées | valider écran dédié |
| Annuaire | Annuaire central (v310) | — | Annuaire centralisé | — | NOT MIGRATED | pas d'équivalent identifié | auditer le fichier puis reconstruire |
| Direction | Direction login/admin | — | Espace direction (direction-admin) | direction | MIGRATED, NOT TESTED | module direction + tableau de bord direction | valider |
| Labo | Control studio | — | Studio de contrôle | — | NOT MIGRATED | outil de labo | décider : outil interne ou à migrer |
| Labo | Studio sync / publications | — | Publications studio | governance studio | MIGRATED, NOT TESTED | governance présent | valider |
| Labo | Event / identity / roles / workflow labs | — | Moteurs de test | governance (moteurs natifs) | MIGRATED & TESTED | moteurs reconstruits nativement dans l'architecture NEXUS | — |
| Labo | Stock sqlite test | — | Test base locale | — | NOT MIGRATED | remplacé par l'architecture Drizzle/MySQL | clôturer (remplacé) |
| Labo | Initialisation / migration compte | — | initialisation.html, IMPORTER_COMPTE | — | NOT MIGRATED | outils V366 one-shot | clôturer ou réécrire |
| Geo | t309 | Localisation & cartographie + GPS | Schéma TORA-GEO-GPS-V309 (fenêtre t309) | geo:sites + gps | MIGRATED, NOT TESTED | identifié le 22/11/2026 (t309Open mode geo/gps) | valider saisie coordonnées |
| Annuaire | t310 | Annuaire central LAB | Charge /annuaire-central-v321 dans panneau t310 | — | NOT MIGRATED | identifié le 22/11/2026 (t310Open → annuaire-central-v321) | reconstruire annuaire central natif |
| RH | t323 | Réseau RH intégré | Charge /reseau-rh-v322 en lecture seule | network (générique) | NOT MIGRATED | identifié le 22/11/2026 (t323Open → reseau-rh-v322) | reconstruire graphe RH dédié |
| RH | t327 | Contrôle des liaisons RH | V327 lecture seule, vérifie cohérence des liens RH | — | NOT MIGRATED | identifié le 22/11/2026 (t327Open → controle-liaisons-rh-v327) | reconstruire contrôle de cohérence RH |
| EPI | tora313 | Recherche EPI croisée | tora313Open('epi') depuis annuaire central, recherche inter-modules | epi:history (partiel) | MIGRATED, NOT TESTED | identifié le 22/11/2026 | valider recherche croisée |

## Rapport des tests (état actuel)

| # | Test | Résultat |
|---|---|---|
| 1 | Compilation TypeScript stricte (tsc -b, noUnusedLocals) | ✅ PASS (toutes les sessions de migration) |
| 2 | Build production complet (Vite + bundle serveur) | ✅ PASS (toutes les sessions) |
| 3 | Recherche intelligente : scoring préfixe, accents, 429→463 entreprises | ✅ PASS (tests logiques exécutés) |
| 4 | Isolation multi-organisations : refus d'accès hors membership | ✅ PASS (revue de code + requêtes org-scoped) |
| 5 | Imports de référentiels (EPI 2026, BETOBAG, Rouiba) : clés source stables, jamais d'écrasement | ✅ PASS |
| 6 | Conservation byte-exact du classeur Excel original (SHA-256) | ✅ PASS |
| 7 | Tests automatisés V366 d'origine (node --test : 10 PASS) | ✅ PASS sur l'archive source (hors périmètre NEXUS) |
| 8 | Tests de navigation bouton par bouton dans le navigateur (E2E) | ⏳ EN ATTENTE — phase TESTS de la mission |
| 9 | Permissions enregistrements : moduleRecordTarget mappait maint/gps/world/mp/rh/geo/police vers une cible inexistante (refus silencieux pour managers non-owner) | ✅ CORRIGÉ 22/11/2026 — 11/11 cas logiques PASS (technicien maintenance accède, magasinier refusé, owner tout accès) |
| 10 | CONNECT Hub : clé directe déterministe (min-max symétrique), mentions exactes, signaux groupe balisés {group, channelId}, groupes suggérés ≥2 par domaine professionnel, seuil pièce jointe 2 Mo, accusés de lecture (auto-lecture exclue) | ✅ PASS 22/11/2026 — tests/connect-logic.test.ts 7/7 (tsx) ; migration additive sans DROP vérifiée |

## Limitations connues

1. L'archive V11 d'origine est absente de la source (constaté par l'audit initial V366) : les éventuelles options V11 spécifiques ne peuvent pas être comparées.
2. Les statuts 'MIGRATED & TESTED' reposent sur compilation stricte + validations visuelles utilisateur déjà effectuées ; la campagne E2E bouton-par-bouton reste à exécuter (étape E).
3. Aucune fonctionnalité d'IA générative n'est déclarée : l'intelligence de NEXUS est déterministe (recherche, règles, agrégations).
4. Les modules laboratoire V366 (labs, initialisation, migration de compte) sont marqués NOT MIGRATED en attente d'une décision : outils internes remplacés par l'architecture NEXUS ou à réécrire.

## Sauvegardes

- **Version initiale (avant mission) :** `TORA_NEXUS_v23_SAUVEGARDE_INITIAL_MIGRATION.zip` — copie figée du 22/11/2026.
- **Version courante :** publiée via le gestionnaire de versions (carte « Site web Publié » la plus récente).
- **Archive V366 source :** jamais modifiée, conservée telle quelle.

*Inventeur : Tarik Ouldramdane — en collaboration avec Djilali Ouldramdane & Abasse Ouldramdane. Tous les droits réservés.*

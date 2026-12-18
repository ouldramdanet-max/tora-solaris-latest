export type CatalogCategory = { code: string; name: string };
export type CatalogSubfamily = CatalogCategory & { categories: CatalogCategory[] };
export type CatalogFamily = CatalogCategory & { subfamilies: CatalogSubfamily[] };

export const CATALOG_TAXONOMY: CatalogFamily[] = [
  {
    "code": "A01",
    "name": "PIÈCES DE RECHANGE MÉCANIQUES",
    "subfamilies": [
      {
        "code": "A0101",
        "name": "Moteur",
        "categories": [
          {
            "code": "A010101",
            "name": "Culasse, soupapes & distribution"
          },
          {
            "code": "A010102",
            "name": "Embiellage (bielles, pistons, chemises, segments, coussinets)"
          },
          {
            "code": "A010103",
            "name": "Injection & alimentation carburant"
          },
          {
            "code": "A010104",
            "name": "Refroidissement moteur"
          },
          {
            "code": "A010105",
            "name": "Échappement"
          },
          {
            "code": "A010106",
            "name": "Lubrification moteur"
          },
          {
            "code": "A010107",
            "name": "Moteurs complets & chauffage"
          }
        ]
      },
      {
        "code": "A0102",
        "name": "Transmission",
        "categories": [
          {
            "code": "A010201",
            "name": "Boîte de vitesses (pignons, synchros, sélecteurs)"
          },
          {
            "code": "A010202",
            "name": "Embrayage"
          },
          {
            "code": "A010203",
            "name": "Cardans & arbres de transmission"
          },
          {
            "code": "A010204",
            "name": "Pont & réducteur"
          },
          {
            "code": "A010205",
            "name": "Courroies, poulies & tendeurs"
          }
        ]
      },
      {
        "code": "A0103",
        "name": "Freinage",
        "categories": [
          {
            "code": "A010301",
            "name": "Plaquettes, garnitures & mâchoires"
          },
          {
            "code": "A010302",
            "name": "Disques, tambours & moyeux"
          },
          {
            "code": "A010303",
            "name": "Accessoires de frein (axes, cames, ressorts, fixations)"
          },
          {
            "code": "A010304",
            "name": "Freinage pneumatique (membranes, valves, déshuileurs)"
          },
          {
            "code": "A010305",
            "name": "Ralentisseur & frein de parking"
          }
        ]
      },
      {
        "code": "A0104",
        "name": "Suspension & direction",
        "categories": [
          {
            "code": "A010401",
            "name": "Amortisseurs"
          },
          {
            "code": "A010402",
            "name": "Lames & ressorts de suspension"
          },
          {
            "code": "A010403",
            "name": "Silent-blocs & supports"
          },
          {
            "code": "A010404",
            "name": "Bras, triangles, bielles & barres"
          },
          {
            "code": "A010405",
            "name": "Direction (rotules, crémaillère, fusée)"
          },
          {
            "code": "A010406",
            "name": "Tasseaux & axes de suspension"
          }
        ]
      },
      {
        "code": "A0105",
        "name": "Roulements & paliers",
        "categories": [
          {
            "code": "A010501",
            "name": "Roulements véhicule (roue, moyeu, pont, direction)"
          },
          {
            "code": "A010502",
            "name": "Roulements & paliers industriels"
          }
        ]
      },
      {
        "code": "A0106",
        "name": "Joints & étanchéité",
        "categories": [
          {
            "code": "A010601",
            "name": "Joints spi & joints à lèvre"
          },
          {
            "code": "A010602",
            "name": "Joints toriques & cordes"
          },
          {
            "code": "A010603",
            "name": "Joints plats, pochettes & kits de joints"
          },
          {
            "code": "A010604",
            "name": "Durites"
          }
        ]
      },
      {
        "code": "A0107",
        "name": "Hydraulique & pneumatique",
        "categories": [
          {
            "code": "A010701",
            "name": "Pompes hydrauliques & de direction"
          },
          {
            "code": "A010702",
            "name": "Vérins"
          },
          {
            "code": "A010703",
            "name": "Distributeurs, électrovannes & valves"
          },
          {
            "code": "A010704",
            "name": "Flexibles & câbles de commande"
          },
          {
            "code": "A010705",
            "name": "Raccords & accessoires pneumatiques"
          },
          {
            "code": "A010706",
            "name": "Compresseur d'air (pièces)"
          }
        ]
      },
      {
        "code": "A0108",
        "name": "Carrosserie & cabine",
        "categories": [
          {
            "code": "A010801",
            "name": "Rétroviseurs"
          },
          {
            "code": "A010802",
            "name": "Vitrage & essuie-glace"
          },
          {
            "code": "A010803",
            "name": "Portières, serrures & poignées"
          },
          {
            "code": "A010804",
            "name": "Pare-chocs, garde-boue & bavettes"
          },
          {
            "code": "A010805",
            "name": "Cabine, sièges & aménagement intérieur"
          },
          {
            "code": "A010806",
            "name": "Accessoires & équipements véhicule"
          },
          {
            "code": "A010807",
            "name": "Réservoirs & bouchons"
          }
        ]
      }
    ]
  },
  {
    "code": "A02",
    "name": "PIÈCES ÉQUIPEMENTS BÉTON",
    "subfamilies": [
      {
        "code": "A0201",
        "name": "Camion malaxeur (toupie)",
        "categories": [
          {
            "code": "A020101",
            "name": "Galets de toupie & axes"
          },
          {
            "code": "A020102",
            "name": "Pièces de malaxage (bras, pelles, blindage, cône)"
          },
          {
            "code": "A020103",
            "name": "Commandes & entraînement toupie"
          },
          {
            "code": "A020104",
            "name": "Circuit d'eau malaxeur"
          },
          {
            "code": "A020105",
            "name": "Toupies complètes"
          }
        ]
      },
      {
        "code": "A0202",
        "name": "Pompe à béton",
        "categories": [
          {
            "code": "A020201",
            "name": "Pièces d'usure pompe (bagues, inserts, joints DN)"
          },
          {
            "code": "A020202",
            "name": "Pièces mécaniques pompe (agitateur, axes, moyeux)"
          },
          {
            "code": "A020203",
            "name": "Tuyauterie & coudes de refoulement"
          }
        ]
      },
      {
        "code": "A0203",
        "name": "Centrale à béton",
        "categories": [
          {
            "code": "A020301",
            "name": "Silos, vannes & trappes"
          },
          {
            "code": "A020302",
            "name": "Pesage & dosage"
          },
          {
            "code": "A020303",
            "name": "Convoyage & adjuvants"
          },
          {
            "code": "A020304",
            "name": "Surpression & circuit d'eau centrale"
          }
        ]
      }
    ]
  },
  {
    "code": "A03",
    "name": "ÉLECTRICITÉ & ÉLECTRONIQUE",
    "subfamilies": [
      {
        "code": "A0301",
        "name": "Démarrage & charge",
        "categories": [
          {
            "code": "A030101",
            "name": "Démarreurs & bendix"
          },
          {
            "code": "A030102",
            "name": "Alternateurs & régulateurs"
          },
          {
            "code": "A030103",
            "name": "Batteries & accumulateurs"
          },
          {
            "code": "A030104",
            "name": "Charbons & balais"
          }
        ]
      },
      {
        "code": "A0302",
        "name": "Éclairage & signalisation",
        "categories": [
          {
            "code": "A030201",
            "name": "Phares & projecteurs"
          },
          {
            "code": "A030202",
            "name": "Feux, clignotants & cabochons"
          },
          {
            "code": "A030203",
            "name": "Lampes & ampoules"
          },
          {
            "code": "A030204",
            "name": "Catadioptres & signalisation"
          }
        ]
      },
      {
        "code": "A0303",
        "name": "Appareillage électrique",
        "categories": [
          {
            "code": "A030301",
            "name": "Relais & fusibles"
          },
          {
            "code": "A030302",
            "name": "Interrupteurs, commodos & commandes"
          },
          {
            "code": "A030303",
            "name": "Capteurs & sondes"
          },
          {
            "code": "A030304",
            "name": "Instrumentation (manos, compteurs, afficheurs)"
          },
          {
            "code": "A030305",
            "name": "Connectique & câblage"
          },
          {
            "code": "A030306",
            "name": "Klaxons, bougies & moteurs électriques"
          },
          {
            "code": "A030307",
            "name": "Électronique embarquée (calculateurs, mémoires)"
          }
        ]
      }
    ]
  },
  {
    "code": "A04",
    "name": "FILTRATION",
    "subfamilies": [
      {
        "code": "A0401",
        "name": "Filtres véhicules",
        "categories": [
          {
            "code": "A040101",
            "name": "Filtres à huile"
          },
          {
            "code": "A040102",
            "name": "Filtres à air"
          },
          {
            "code": "A040103",
            "name": "Filtres à gasoil & préfiltres"
          },
          {
            "code": "A040104",
            "name": "Filtres de transmission (ATF, boîte)"
          },
          {
            "code": "A040105",
            "name": "Filtres climatisation, dessiccateurs & reniflards"
          }
        ]
      },
      {
        "code": "A0402",
        "name": "Filtres industriels",
        "categories": [
          {
            "code": "A040201",
            "name": "Cartouches & éléments filtrants"
          },
          {
            "code": "A040202",
            "name": "Filtres silo & compresseur"
          },
          {
            "code": "A040203",
            "name": "Filtres à eau"
          }
        ]
      }
    ]
  },
  {
    "code": "A05",
    "name": "PNEUMATIQUES",
    "subfamilies": [
      {
        "code": "A0501",
        "name": "Pneus",
        "categories": [
          {
            "code": "A050101",
            "name": "Pneus poids lourds"
          },
          {
            "code": "A050102",
            "name": "Pneus véhicules légers"
          }
        ]
      },
      {
        "code": "A0502",
        "name": "Roues & accessoires",
        "categories": [
          {
            "code": "A050201",
            "name": "Jantes"
          },
          {
            "code": "A050202",
            "name": "Chambres à air, valves & accessoires"
          }
        ]
      }
    ]
  },
  {
    "code": "A06",
    "name": "LUBRIFIANTS, FLUIDES & CARBURANTS",
    "subfamilies": [
      {
        "code": "A0601",
        "name": "Huiles",
        "categories": [
          {
            "code": "A060101",
            "name": "Huiles moteur"
          },
          {
            "code": "A060102",
            "name": "Huiles transmission & pont"
          },
          {
            "code": "A060103",
            "name": "Huiles hydrauliques & direction"
          },
          {
            "code": "A060104",
            "name": "Huiles industrielles (réducteur)"
          }
        ]
      },
      {
        "code": "A0602",
        "name": "Graisses",
        "categories": [
          {
            "code": "A060201",
            "name": "Graisses"
          }
        ]
      },
      {
        "code": "A0603",
        "name": "Fluides techniques",
        "categories": [
          {
            "code": "A060301",
            "name": "Liquides de refroidissement"
          },
          {
            "code": "A060302",
            "name": "Liquides de frein"
          },
          {
            "code": "A060303",
            "name": "Lave-glace"
          },
          {
            "code": "A060304",
            "name": "Électrolyte & eau distillée"
          },
          {
            "code": "A060305",
            "name": "Gaz & huile de climatisation"
          }
        ]
      },
      {
        "code": "A0604",
        "name": "Carburants",
        "categories": [
          {
            "code": "A060401",
            "name": "Gasoil"
          },
          {
            "code": "A060402",
            "name": "Essence"
          }
        ]
      }
    ]
  },
  {
    "code": "A07",
    "name": "QUINCAILLERIE & DROGUERIE",
    "subfamilies": [
      {
        "code": "A0701",
        "name": "Boulonnerie & fixation",
        "categories": [
          {
            "code": "A070101",
            "name": "Vis, boulons, écrous & rondelles"
          },
          {
            "code": "A070102",
            "name": "Goujons & tiges filetées"
          },
          {
            "code": "A070103",
            "name": "Chevilles, clous & rivets"
          },
          {
            "code": "A070104",
            "name": "Colliers & attaches"
          },
          {
            "code": "A070105",
            "name": "Graisseurs"
          }
        ]
      },
      {
        "code": "A0702",
        "name": "Colles, mastics & étanchéité",
        "categories": [
          {
            "code": "A070201",
            "name": "Colles"
          },
          {
            "code": "A070202",
            "name": "Mastics & silicones"
          },
          {
            "code": "A070203",
            "name": "Rubans, téflon & papiers joint"
          }
        ]
      },
      {
        "code": "A0703",
        "name": "Peinture & traitement de surface",
        "categories": [
          {
            "code": "A070301",
            "name": "Peintures, vernis & antirouille"
          },
          {
            "code": "A070302",
            "name": "Diluants, durcisseurs, décapants & dégrippants"
          },
          {
            "code": "A070303",
            "name": "Accessoires de peinture & ponçage"
          }
        ]
      },
      {
        "code": "A0704",
        "name": "Plomberie & sanitaire",
        "categories": [
          {
            "code": "A070401",
            "name": "Robinetterie & vannes"
          },
          {
            "code": "A070402",
            "name": "Raccords plomberie (coudes, tés, réductions, manchons)"
          },
          {
            "code": "A070403",
            "name": "Tuyaux & flexibles plomberie"
          },
          {
            "code": "A070404",
            "name": "Sanitaires & chauffe-eau"
          },
          {
            "code": "A070405",
            "name": "Pompes à eau & réservoirs"
          }
        ]
      },
      {
        "code": "A0705",
        "name": "Électricité bâtiment",
        "categories": [
          {
            "code": "A070501",
            "name": "Câbles électriques"
          },
          {
            "code": "A070502",
            "name": "Prises, multiprises & dominos"
          },
          {
            "code": "A070503",
            "name": "Éclairage bâtiment & baladeuses"
          },
          {
            "code": "A070504",
            "name": "Interrupteurs bâtiment"
          }
        ]
      },
      {
        "code": "A0706",
        "name": "Serrurerie & quincaillerie générale",
        "categories": [
          {
            "code": "A070601",
            "name": "Serrures, cadenas & canons"
          },
          {
            "code": "A070602",
            "name": "Cordes, sangles & arrimage"
          },
          {
            "code": "A070603",
            "name": "Roues & roulettes"
          },
          {
            "code": "A070604",
            "name": "Quincaillerie diverse"
          }
        ]
      }
    ]
  },
  {
    "code": "A08",
    "name": "OUTILLAGE & MATÉRIEL",
    "subfamilies": [
      {
        "code": "A0801",
        "name": "Outillage à main",
        "categories": [
          {
            "code": "A080101",
            "name": "Clés & douilles"
          },
          {
            "code": "A080102",
            "name": "Tournevis, pinces, marteaux & limes"
          },
          {
            "code": "A080103",
            "name": "Mesure & traçage"
          },
          {
            "code": "A080104",
            "name": "Coupe & grattage (cutters, scies, burins)"
          }
        ]
      },
      {
        "code": "A0802",
        "name": "Outillage électroportatif & pneumatique",
        "categories": [
          {
            "code": "A080201",
            "name": "Machines électroportatives"
          },
          {
            "code": "A080202",
            "name": "Outils pneumatiques"
          }
        ]
      },
      {
        "code": "A0803",
        "name": "Équipement d'atelier",
        "categories": [
          {
            "code": "A080301",
            "name": "Levage (crics, palans)"
          },
          {
            "code": "A080302",
            "name": "Graissage & vidange (pompes, pistolets)"
          },
          {
            "code": "A080303",
            "name": "Outillage spécifique garage"
          },
          {
            "code": "A080304",
            "name": "Compresseurs & accessoires air"
          }
        ]
      },
      {
        "code": "A0804",
        "name": "Accessoires d'outillage",
        "categories": [
          {
            "code": "A080401",
            "name": "Disques & abrasifs"
          },
          {
            "code": "A080402",
            "name": "Mèches, forets & fraises"
          }
        ]
      },
      {
        "code": "A0805",
        "name": "Outillage de chantier",
        "categories": [
          {
            "code": "A080501",
            "name": "Pelles, pioches, brouettes & manches"
          },
          {
            "code": "A080502",
            "name": "Matériel de nettoyage"
          }
        ]
      }
    ]
  },
  {
    "code": "A09",
    "name": "FERRONNERIE, TÔLERIE & SOUDURE",
    "subfamilies": [
      {
        "code": "A0901",
        "name": "Produits sidérurgiques",
        "categories": [
          {
            "code": "A090101",
            "name": "Tôles"
          },
          {
            "code": "A090102",
            "name": "Profilés & fers (plat, rond, carré, cornière, IPE)"
          },
          {
            "code": "A090103",
            "name": "Tubes acier"
          },
          {
            "code": "A090104",
            "name": "Lots métalliques & ferraille"
          },
          {
            "code": "A090105",
            "name": "Accessoires de ferronnerie (paumelles, bouchons)"
          }
        ]
      },
      {
        "code": "A0902",
        "name": "Soudure & coupage",
        "categories": [
          {
            "code": "A090201",
            "name": "Consommables de soudure (baguettes, étain, poudre)"
          },
          {
            "code": "A090202",
            "name": "Gaz industriels"
          },
          {
            "code": "A090203",
            "name": "Matériel de soudure & coupage"
          }
        ]
      }
    ]
  },
  {
    "code": "A10",
    "name": "HYGIÈNE, SÉCURITÉ & EPI",
    "subfamilies": [
      {
        "code": "A1001",
        "name": "Équipements de protection individuelle",
        "categories": [
          {
            "code": "A100101",
            "name": "Tenues de travail & vêtements"
          },
          {
            "code": "A100102",
            "name": "Gants"
          },
          {
            "code": "A100103",
            "name": "Protection tête, yeux, voies respiratoires & ouïe"
          },
          {
            "code": "A100104",
            "name": "Chaussures de sécurité"
          }
        ]
      },
      {
        "code": "A1002",
        "name": "Sécurité incendie & secours",
        "categories": [
          {
            "code": "A100201",
            "name": "Extincteurs & RIA"
          },
          {
            "code": "A100202",
            "name": "Pharmacie & premiers secours"
          },
          {
            "code": "A100203",
            "name": "Signalisation & sécurité"
          }
        ]
      },
      {
        "code": "A1003",
        "name": "Produits d'entretien & nettoyage",
        "categories": [
          {
            "code": "A100301",
            "name": "Produits de nettoyage"
          },
          {
            "code": "A100302",
            "name": "Insecticides & raticides"
          },
          {
            "code": "A100303",
            "name": "Chiffons, balais & sacs à déchets"
          }
        ]
      }
    ]
  },
  {
    "code": "A12",
    "name": "FRAIS GÉNÉRAUX & DIVERS",
    "subfamilies": [
      {
        "code": "A1201",
        "name": "Restauration & hébergement",
        "categories": [
          {
            "code": "A120101",
            "name": "Restauration & boissons"
          },
          {
            "code": "A120102",
            "name": "Literie & équipement dortoir"
          },
          {
            "code": "A120103",
            "name": "Produits & ustensiles ménagers"
          }
        ]
      },
      {
        "code": "A1202",
        "name": "Transport & logistique",
        "categories": [
          {
            "code": "A120201",
            "name": "Transport & enlèvement"
          },
          {
            "code": "A120202",
            "name": "Location d'engins"
          },
          {
            "code": "A120203",
            "name": "Parking & gardiennage"
          }
        ]
      },
      {
        "code": "A1203",
        "name": "Administratif",
        "categories": [
          {
            "code": "A120301",
            "name": "Fournitures de bureau & imprimés"
          },
          {
            "code": "A120302",
            "name": "Frais administratifs & réglementaires"
          },
          {
            "code": "A120303",
            "name": "Cachets, clés & petits frais"
          }
        ]
      },
      {
        "code": "A1204",
        "name": "Aménagement & construction",
        "categories": [
          {
            "code": "A120401",
            "name": "Matériaux de construction"
          },
          {
            "code": "A120402",
            "name": "Aménagement & mobilier"
          }
        ]
      }
    ]
  },
  {
    "code": "S11",
    "name": "SERVICES & PRESTATIONS DE MAINTENANCE",
    "subfamilies": [
      {
        "code": "S1101",
        "name": "Réparations mécaniques",
        "categories": [
          {
            "code": "S110101",
            "name": "Réparation moteur & culasse"
          },
          {
            "code": "S110102",
            "name": "Réparation transmission & embrayage"
          },
          {
            "code": "S110103",
            "name": "Réparation freinage & ABS"
          },
          {
            "code": "S110104",
            "name": "Réparation suspension & direction"
          },
          {
            "code": "S110105",
            "name": "Réparation hydraulique (vérins, flexibles, câbles)"
          },
          {
            "code": "S110106",
            "name": "Réparation électrique & climatisation"
          },
          {
            "code": "S110107",
            "name": "Réparation matériel & équipements"
          }
        ]
      },
      {
        "code": "S1102",
        "name": "Pneumatique & roues",
        "categories": [
          {
            "code": "S110201",
            "name": "Réparation, montage & équilibrage roues"
          },
          {
            "code": "S110202",
            "name": "Géométrie & parallélisme"
          }
        ]
      },
      {
        "code": "S1103",
        "name": "Usinage, tôlerie & soudure",
        "categories": [
          {
            "code": "S110301",
            "name": "Coupe, pliage & perçage tôle"
          },
          {
            "code": "S110302",
            "name": "Soudure"
          },
          {
            "code": "S110303",
            "name": "Usinage & fabrication de pièces"
          }
        ]
      },
      {
        "code": "S1104",
        "name": "Entretien & diagnostic",
        "categories": [
          {
            "code": "S110401",
            "name": "Diagnostic & contrôles"
          },
          {
            "code": "S110402",
            "name": "Vidange, lavage & entretien courant"
          },
          {
            "code": "S110403",
            "name": "Main d'œuvre & dépannage"
          }
        ]
      }
    ]
  }
];

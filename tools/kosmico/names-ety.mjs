// Etimologie dei nomi propri delle stelle (nomi approvati dall'IAU, catalogo WGSN). Scritte a mano.
// Una riga per stella: Nome | lingua | scrittura originale | significato IT | significato EN | nota IT | nota EN
// Lingue: ar arabo · gr greco · la latino · zh cinese · pe persiano · sa sanscrito · au lingue aborigene australiane · pa lingue del Pacifico
//         am lingue delle Americhe · ot altre lingue e origini incerte · mo nomi moderni (concorsi IAU) · as cognomi e sigle di catalogo
// Dove l'origine o il significato non sono certi il campo è lasciato vuoto: meglio tacere che inventare.
export const LANGS = [
  ['ar', 'Arabo', 'Arabic', '#f4c15d'], ['gr', 'Greco', 'Greek', '#5ec2f5'], ['la', 'Latino', 'Latin', '#f0705a'], ['zh', 'Cinese', 'Chinese', '#e052c4'],
  ['pe', 'Persiano', 'Persian', '#a58bff'], ['sa', 'Sanscrito', 'Sanskrit', '#ff9fcf'], ['au', 'Aborigeno australiano', 'Australian Aboriginal', '#6fdc8c'],
  ['pa', 'Lingue del Pacifico', 'Pacific languages', '#3fd6c6'], ['am', 'Lingue delle Americhe', 'Languages of the Americas', '#c5e04a'],
  ['ot', 'Altre o incerte', 'Other or uncertain', '#bcc7e6'], ['mo', 'Nomi moderni', 'Modern names', '#8693ad'], ['as', 'Astronomi e cataloghi', 'Astronomers and catalogues', '#e3e8f5'],
];

export const ETY = `
Sirius|gr|Σείριος|lo scintillante, l’ardente|the scorching one|Già Omero la chiama così. Da lei viene «canicola»: sorgeva insieme al Sole nei giorni più caldi dell’anno.|Homer already calls it that. Hence “dog days”: it rose with the Sun in the hottest weeks of the year.
Canopus|gr|Κάνωβος|Canopo, il timoniere|Canopus, the helmsman|Nel mito greco era il timoniere della flotta di Menelao, morto in Egitto; la città di Canopo prese il suo nome.|In Greek myth he was the helmsman of Menelaus’s fleet, who died in Egypt; the city of Canopus was named after him.
Arcturus|gr|Ἀρκτοῦρος|il guardiano dell’Orsa|guardian of the bear|Árktos «orso» + oûros «guardiano»: sorge dietro l’Orsa Maggiore, come se la inseguisse.|Árktos “bear” + oûros “guardian”: it rises behind the Great Bear, as if following it.
Rigil Kentaurus|ar|رِجْل ٱلْقِنْطُورُس|il piede del Centauro|the Centaur’s foot|Arabo rijl al-qanṭūrus, con una parola greca dentro: «qanṭūrus» è «centauro». È il sistema più vicino al Sole.|Arabic rijl al-qanṭūrus, with a Greek word inside: “qanṭūrus” is “centaur”. It is the system nearest the Sun.
Vega|ar|الواقع|l’aquila che scende in picchio|the swooping eagle|Da al-nasr al-wāqiʿ: gli arabi vedevano la Lira come un’aquila con le ali chiuse, in picchiata.|From al-nasr al-wāqiʿ: Arabs saw the Lyre as an eagle diving with folded wings.
Capella|la|Capella|la piccola capra|the little she-goat|Diminutivo di capra: nel mito è la capra Amaltea che allattò Zeus bambino.|A diminutive of “goat”: in myth she is Amalthea, the goat that suckled the infant Zeus.
Rigel|ar|رِجْل|il piede|the foot|Da rijl al-jawzāʾ, «il piede del Gigante»: è il piede sinistro di Orione.|From rijl al-jawzāʾ, “the Giant’s foot”: it is Orion’s left foot.
Procyon|gr|Προκύων|prima del Cane|before the Dog|Pro «davanti» + kýōn «cane»: sorge poco prima di Sirio, il Cane Maggiore.|Pro “before” + kýōn “dog”: it rises just before Sirius, the Great Dog.
Achernar|ar|آخِر ٱلنَّهْر|la fine del fiume|the end of the river|Da ākhir al-nahr: è la stella all’estremità sud dell’Eridano, il «fiume» del cielo.|From ākhir al-nahr: the star at the southern end of Eridanus, the sky’s “river”.
Betelgeuse|ar|يَد ٱلْجَوْزَاء|la mano del Gigante|the Giant’s hand|Da yad al-jawzāʾ. La B iniziale nacque da un errore dei copisti medievali, che lessero la «y» come «b».|From yad al-jawzāʾ. The initial B came from a medieval copyist’s slip, who read the “y” as “b”.
Hadar|ar||||L’origine araba è incerta. L’altro nome, Agena, viene dal latino genu, «ginocchio» (del Centauro).|Its Arabic origin is uncertain. The other name, Agena, is from Latin genu, “knee” (of the Centaur).
Altair|ar|الطائر|l’uccello in volo|the flying bird|Da al-nasr al-ṭāʾir, «l’aquila che vola»: la stessa immagine di Vega, ma con le ali aperte.|From al-nasr al-ṭāʾir, “the flying eagle”: the same picture as Vega, but with wings spread.
Acrux|la||Alfa della Croce|Alpha of the Cross|Contrazione moderna di «Alpha Crucis». Non è un nome antico: lo hanno coniato i cartografi.|A modern contraction of “Alpha Crucis”. Not an ancient name: chart makers coined it.
Aldebaran|ar|الدَّبَران|il seguace|the follower|Da al-dabarān, «colui che segue»: nel cielo segue le Pleiadi.|From al-dabarān, “the one that follows”: in the sky it follows the Pleiades.
Spica|la|Spīca|la spiga|the ear of grain|La spiga che la Vergine tiene in mano. Confrontando la sua posizione con quella di secoli prima, Ipparco scoprì la precessione degli equinozi.|The ear of grain held by the Maiden. By comparing its position with older records, Hipparchus discovered the precession of the equinoxes.
Antares|gr|Ἀντάρης|il rivale di Ares|rival of Ares (Mars)|Anti-Ares: rossa come Marte, brilla nello Scorpione e sembra contenderne il colore.|Anti-Ares: red like Mars, it shines in Scorpius and seems to rival its colour.
Pollux|la|Pollux|Polluce, il pugile|Pollux, the boxer|Il gemello immortale, figlio di Zeus, che con il fratello Castore forma i Gemelli.|The immortal twin, son of Zeus, who with his brother Castor makes up the Twins.
Fomalhaut|ar|فَم ٱلْحُوت|la bocca del pesce|the fish’s mouth|Da fam al-ḥūt al-janūbī, «la bocca del Pesce del Sud». Attorno ha un grande anello di polvere.|From fam al-ḥūt al-janūbī, “the mouth of the Southern Fish”. A great ring of dust surrounds it.
Mimosa|la|Mimosa|la mimosa|the mimosa|Nome di uso moderno, dall’origine incerta: forse il fiore giallo.|A name of modern use, of uncertain origin: perhaps the yellow flower.
Deneb|ar|ذَنَب|la coda|the tail|Da dhanab al-dajāja, «la coda della gallina»: è la coda del Cigno.|From dhanab al-dajāja, “the hen’s tail”: it is the tail of the Swan.
Toliman|ar|الظليمان|i due struzzi|the two ostriches|Da al-ẓalīmān. È l’altro nome di Alfa Centauri, la stella più vicina visibile a occhio nudo.|From al-ẓalīmān. It is another name for Alpha Centauri, the nearest star visible to the naked eye.
Regulus|la|Rēgulus|piccolo re|little king|Diminutivo di rex, «re». Lo chiamò così Copernico; gli antichi lo dicevano «il cuore del Leone».|A diminutive of rex, “king”. Copernicus called it so; the ancients said “the Lion’s heart”.
Adhara|ar|العذارى|le vergini|the maidens|Da al-ʿadhārā: gli arabi chiamavano così un gruppo di stelle del Cane Maggiore.|From al-ʿadhārā: Arabs used the word for a group of stars in the Great Dog.
Castor|la|Castor|Castore, il domatore di cavalli|Castor, the horse tamer|Il gemello mortale di Polluce. Questa «stella» è in realtà un sistema di sei stelle.|Pollux’s mortal twin. This “star” is really a system of six stars.
Gacrux|la||Gamma della Croce|Gamma of the Cross|Come Acrux: contrazione moderna di «Gamma Crucis».|Like Acrux: a modern contraction of “Gamma Crucis”.
Shaula|ar|الشَّوْلَة|la coda alzata|the raised tail|Da al-shawla: è il pungiglione dello Scorpione, puntato in alto.|From al-shawla: the Scorpion’s stinger, raised high.
Bellatrix|la|Bellātrix|la guerriera|the female warrior|In latino «colei che combatte». È la spalla sinistra di Orione.|In Latin “she who fights”. It is Orion’s left shoulder.
Elnath|ar|النَّطْح|colui che cozza|the butting one|Da al-nāṭiḥ: la punta del corno del Toro, che incorna.|From al-nāṭiḥ: the tip of the Bull’s horn, as it gores.
Miaplacidus|ar||acque calme|calm waters|Un nome ibrido: l’arabo mā’ «acqua» più il latino placidus «calmo».|A hybrid: Arabic mā’ “water” plus Latin placidus “calm”.
Alnilam|ar|النِّظَام|la fila di perle|the string of pearls|Da al-niẓām: la stella centrale della Cintura di Orione.|From al-niẓām: the middle star of Orion’s Belt.
Alnair|ar|النَّيِّر|il luminoso|the bright one|Da al-nayyir: «il luminoso (della coda della Gru)».|From al-nayyir: “the bright one (in the Crane’s tail)”.
Alnitak|ar|النِّطَاق|la cintura|the belt|Da al-niṭāq: la stella a est della Cintura di Orione.|From al-niṭāq: the easternmost star of Orion’s Belt.
Alioth|ar|الأَلْيَة|la coda grassa della pecora|the sheep’s fat tail|Da al-alyah. È la più luminosa delle sette stelle del Grande Carro.|From al-alyah. It is the brightest of the seven stars of the Big Dipper.
Mirfak|ar|مِرْفَق|il gomito|the elbow|Da mirfaq al-thurayyā, «il gomito delle Pleiadi».|From mirfaq al-thurayyā, “the elbow of the Pleiades”.
Kaus Australis|ar|قَوْس|l’arco del sud|the southern bow|Arabo qaws «arco» e latino australis «meridionale»: la parte sud dell’arco del Sagittario.|Arabic qaws “bow” and Latin australis “southern”: the southern part of Sagittarius’s bow.
Dubhe|ar|دُبّ|l’orso|the bear|Da ẓahr al-dubb al-akbar, «il dorso dell’Orsa Maggiore». Con Merak indica la Stella Polare.|From ẓahr al-dubb al-akbar, “the back of the Great Bear”. With Merak it points to the Pole Star.
Wezen|ar|الوزن|il peso|the weight|Da al-wazn, «il peso».|From al-wazn, “the weight”.
Alkaid|ar|القائد|il capo|the leader|Da «il capo delle figlie della barella»: gli arabi vedevano il Carro come un feretro seguito dalle figlie in lutto.|From “the leader of the daughters of the bier”: Arabs saw the Dipper as a coffin followed by mourning daughters.
Avior|mo||||Nome senza etimologia: lo hanno coniato negli anni Trenta per le tavole di navigazione aerea britanniche.|A name without etymology: it was coined in the 1930s for British air-navigation tables.
Sargas|ot||||Origine incerta: forse sumerica.|Origin uncertain: perhaps Sumerian.
Menkalinan|ar|مَنْكِب ذِي ٱلْعِنَان|la spalla di chi tiene le redini|the shoulder of the rein-holder|È la spalla dell’Auriga, il cocchiere.|It is the shoulder of Auriga, the charioteer.
Atria|la||Alfa del Triangolo Australe|Alpha of the Southern Triangle|Contrazione moderna di «α Trianguli Australis».|A modern contraction of “α Trianguli Australis”.
Alhena|ar|الْحَنْعَة|il marchio sul collo del cammello|the brand on the camel’s neck|Da al-hanʿa: il segno a fuoco che si faceva sul collo dei cammelli.|From al-hanʿa: the brand burned onto camels’ necks.
Alsephina|ar|السفينة|la nave|the ship|Da al-safīna: una stella della Vela, parte della grande nave Argo.|From al-safīna: a star of Vela, part of the great ship Argo.
Peacock|mo||il pavone|the peacock|Nome inglese coniato negli anni Trenta per Alfa Pavonis, dal latino pavo.|An English name coined in the 1930s for Alpha Pavonis, from Latin pavo.
Polaris|la|Polāris|polare|of the pole|Latino «del polo». Lo è da pochi secoli e lo resterà per altri: l’asse della Terra oscilla in 26 000 anni.|Latin “of the pole”. It has been so for a few centuries and will stay so for a few more: Earth’s axis wobbles in 26,000 years.
Mirzam|ar|المرزم|l’annunciatore|the announcer|Da al-murzim: sorge poco prima di Sirio, e ne annuncia l’arrivo.|From al-murzim: it rises just before Sirius, announcing it.
Alphard|ar|الفَرْد|il solitario|the solitary one|Da al-fard: nel cuore dell’Idra non ci sono altre stelle luminose.|From al-fard: there are no other bright stars in the heart of Hydra.
Hamal|ar|الحَمَل|l’agnello|the lamb|Da ras al-ḥamal, «la testa dell’agnello»: la costellazione è l’Ariete.|From ras al-ḥamal, “the lamb’s head”: the constellation is the Ram.
Algieba|ar|الجَبْهَة|la fronte|the forehead|Da al-jabha, «la fronte (del Leone)». È una bella doppia stella, due soli gialli.|From al-jabha, “the (Lion’s) forehead”. It is a fine double star, two golden suns.
Diphda|ar|الضِّفْدَع|la seconda rana|the second frog|Da al-ḍifdaʿ al-thānī: la prima rana era Fomalhaut.|From al-ḍifdaʿ al-thānī: the first frog was Fomalhaut.
Nunki|ot||||Nome di origine babilonese, legato alla «proclamazione del mare».|A name of Babylonian origin, linked to the “proclamation of the sea”.
Menkent|ar|مَنْكِب ٱلْقِنْطُورُس|la spalla del Centauro|the Centaur’s shoulder|Da mankib al-qanṭūrus.|From mankib al-qanṭūrus.
Alpheratz|ar|سُرَّة ٱلْفَرَس|l’ombelico del cavallo|the horse’s navel|Da surrat al-faras: un tempo apparteneva anche a Pegaso, oggi è la testa di Andromeda.|From surrat al-faras: it once belonged to Pegasus too, today it is Andromeda’s head.
Mirach|ar|الـمِئْزَر|il perizoma|the loincloth|Da al-miʾzar. Da lei due «salti» di stelle portano alla galassia di Andromeda.|From al-miʾzar. From it, two star-hops lead to the Andromeda Galaxy.
Saiph|ar|سَيْف ٱلْجَبَّار|la spada del gigante|the giant’s sword|Da sayf al-jabbār: è il ginocchio di Orione, ma ne ricorda la spada.|From sayf al-jabbār: it is Orion’s knee, yet it recalls his sword.
Kochab|ar|كَوْكَب|la stella|the star|Da kawkab. Con Pherkad era la «guardiana del polo» ai tempi in cui la stella polare era un’altra.|From kawkab. With Pherkad it was the “guardian of the pole” when the pole star was another.
Tiaki|pa||il guardiano|the guardian|Dal māori tiaki, «custodire, proteggere». Nome adottato dall’IAU.|From Māori tiaki, “to guard, to protect”. A name adopted by the IAU.
Rasalhague|ar|رَأْس ٱلْحَوَّاء|la testa del domatore di serpenti|the snake charmer’s head|Da raʾs al-ḥawwāʾ: è la testa di Ofiuco.|From raʾs al-ḥawwāʾ: it is the head of Ophiuchus.
Algol|ar|رَأْس ٱلْغُول|la testa del demone|the demon’s head|Da raʾs al-ghūl: la testa mozzata di Medusa. Ogni 2 giorni e 21 ore si offusca: le due stelle si eclissano. Goodricke lo spiegò nel 1783.|From raʾs al-ghūl: Medusa’s severed head. Every 2 days 21 hours it dims: the two stars eclipse each other. Goodricke explained it in 1783.
Almach|ar|العناق|il caracal|the caracal|Da al-ʿanāq al-arḍ, un piccolo felino del deserto.|From al-ʿanāq al-arḍ, a small desert cat.
Denebola|ar|ذَنَب ٱلْأَسَد|la coda del leone|the lion’s tail|Da dhanab al-asad.|From dhanab al-asad.
Cih|zh|策|la frusta|the whip|Dal cinese Cè: la frusta del cocchiere, una delle stelle del cielo cinese.|From Chinese Cè: the charioteer’s whip, a figure of the Chinese sky.
Naos|gr|ναός|la nave|the ship|Dal greco naûs: la poppa della nave Argo.|From Greek naûs: the stern of the ship Argo.
Aspidiske|gr|ἀσπιδίσκη|il piccolo scudo|the little shield|Dal greco aspidískē: un piccolo scudo, nella nave Argo.|From Greek aspidískē: a little shield, on the ship Argo.
Alphecca|ar|الفكة|la corona spezzata|the broken ring|Da al-fakkah. Si chiama anche Gemma, il «gioiello» della Corona Boreale.|From al-fakkah. It is also called Gemma, the “jewel” of the Northern Crown.
Suhail|ar|سُهَيْل|||Suhayl era il nome arabo di Canopo, poi passato a questa stella della Vela.|Suhayl was the Arabic name of Canopus, later given to this star of Vela.
Mizar|ar|مِئْزَر|il perizoma|the loincloth|Con la vicina Alcor è la prova della vista degli arabi. Fu la prima stella doppia scoperta al telescopio (1650) e fotografata (1857).|With nearby Alcor it was the Arabs’ eyesight test. It was the first double star found with a telescope (1650) and photographed (1857).
Sadr|ar|الصَّدْر|il petto|the chest|Da ṣadr al-dajāja, «il petto della gallina»: il Cigno.|From ṣadr al-dajāja, “the hen’s chest”: the Swan.
Schedar|ar|الصَّدْر|il petto|the breast|Da ṣadr: il petto di Cassiopea.|From ṣadr: Cassiopeia’s breast.
Eltanin|ar|التِّنِّين|il drago|the dragon|Da al-tinnīn. Osservandola, Bradley scoprì nel 1728 l’aberrazione della luce.|From al-tinnīn. By observing it, Bradley discovered the aberration of light in 1728.
Mintaka|ar|المنطقة|la cintura|the belt|Da al-manṭaqa: la stella più a ovest della Cintura di Orione.|From al-manṭaqa: the westernmost star of Orion’s Belt.
Caph|ar|الكف|la mano tinta|the stained hand|Da kaff al-khaḍīb, «la mano tinta di hennè».|From kaff al-khaḍīb, “the henna-stained hand”.
Dschubba|ar|الجَبْهَة|la fronte|the forehead|Da al-jabha: la fronte dello Scorpione.|From al-jabha: the Scorpion’s forehead.
Larawag|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Merak|ar|المَرَاق|i lombi|the loins|Da al-maraqq, i fianchi dell’Orsa.|From al-maraqq, the Bear’s flanks.
Izar|ar|إِزَار|il velo, il perizoma|the veil, the girdle|Da izār. Il nome latino Pulcherrima significa «bellissima».|From izār. Its Latin name Pulcherrima means “most beautiful”.
Enif|ar|أَنْف|il naso|the nose|Da anf: il naso di Pegaso.|From anf: Pegasus’s nose.
Ankaa|ar|العنقاء|la fenice|the phoenix|Da al-ʿanqāʾ, la fenice. La costellazione è la Fenice.|From al-ʿanqāʾ, the phoenix. The constellation is the Phoenix.
Phecda|ar|فَخْذ|la coscia|the thigh|Da fakhdh al-dubb, «la coscia dell’orsa».|From fakhdh al-dubb, “the bear’s thigh”.
Sabik|ar|السابق|il precedente|the preceding one|Da al-sābiq.|From al-sābiq.
Scheat|ar|الساعد|l’avambraccio|the forearm|Da al-sāʿid.|From al-sāʿid.
Aludra|ar|العذراء|la vergine|the virgin|Da al-ʿadhrāʾ.|From al-ʿadhrāʾ.
Alderamin|ar|الذراع اليمين|il braccio destro|the right arm|Da al-dhirāʿ al-yamīn.|From al-dhirāʿ al-yamīn.
Markeb|ar|المركب|la nave|the ship|Da al-markab: una stella della Vela.|From al-markab: a star of Vela.
Aljanah|ar|الجناح|l’ala|the wing|Da al-janāḥ: l’ala del Cigno.|From al-janāḥ: the Swan’s wing.
Markab|ar|المركب|la nave, la sella|the ship, the saddle|Da al-markab.|From al-markab.
Menkar|ar|المنخر|le froge|the nostril|Da al-minkhar: il naso della Balena.|From al-minkhar: the Whale’s nose.
Zosma|gr|ζωστήρ|la cintura|the girdle|Dal greco zōstḗr.|From Greek zōstḗr.
Acrab|ar|العقرب|lo scorpione|the scorpion|Da al-ʿaqrab.|From al-ʿaqrab.
Arneb|ar|الأرنب|la lepre|the hare|Da al-arnab: la costellazione è la Lepre.|From al-arnab: the constellation is the Hare.
Gienah|ar|الجناح|l’ala|the wing|Da al-janāḥ al-ghurāb, «l’ala del corvo».|From al-janāḥ al-ghurāb, “the crow’s wing”.
Ascella|la|Axilla|l’ascella|the armpit|Dal latino axilla.|From Latin axilla.
Zubeneschamali|ar|الزُّبَانَى ٱلشَّمَالِيّ|l’artiglio del nord|the northern claw|Da al-zubān al-shamāliyy: la Bilancia era un tempo le chele dello Scorpione.|From al-zubān al-shamāliyy: Libra was once the Scorpion’s claws.
Unukalhai|ar|عُنُق ٱلْحَيَّة|il collo del serpente|the serpent’s neck|Da ʿunuq al-ḥayya.|From ʿunuq al-ḥayya.
Sheratan|ar|الشرطان|i due segni|the two signs|Da al-sharaṭān.|From al-sharaṭān.
Phact|ar|فَاخِتَة|la colomba dal collare|the ring dove|Da fākhitah. La costellazione è la Colomba.|From fākhitah. The constellation is the Dove.
Mahasim|ar|المعصم|il polso|the wrist|Da al-miʿṣam.|From al-miʿṣam.
Ruchbah|ar|الركبة|il ginocchio|the knee|Da rukbah.|From rukbah.
Muphrid|ar|المفرد|il solitario|the solitary|Da al-mufrid.|From al-mufrid.
Lesath|ar|اللسعة|la puntura|the sting|Da al-lasʿah: il pungiglione.|From al-lasʿah: the sting.
Kaus Media|ar|قَوْس|l’arco di mezzo|the middle bow|Arabo qaws «arco» e latino media «di mezzo».|Arabic qaws “bow” and Latin media “middle”.
Yed Prior|ar|يَد|la mano di prima|the foremost hand|Arabo yad «mano» e latino prior «anteriore».|Arabic yad “hand” and Latin prior “earlier”.
Porrima|la|Porrima|dea della profezia|goddess of prophecy|Una delle due divinità romane delle nascite e delle profezie.|One of the two Roman goddesses of birth and prophecy.
Zubenelgenubi|ar|الزُّبَانَى ٱلْجَنُوبِيّ|l’artiglio del sud|the southern claw|Da al-zubān al-janūbiyy.|From al-zubān al-janūbiyy.
Cebalrai|ar|كَلْب ٱلرَّاعِي|il cane del pastore|the shepherd’s dog|Da kalb al-rāʿī.|From kalb al-rāʿī.
Cursa|ar|الكرسي|lo sgabello|the chair|Da al-kursiyy: il sedile di Orione.|From al-kursiyy: Orion’s seat.
Kornephoros|gr|κορυνηφόρος|il portatore di clava|the club-bearer|Dal greco: la clava di Eracle.|From Greek: Heracles’s club.
Rasalgethi|ar|رَأْس ٱلْجَاثِي|la testa dell’inginocchiato|the kneeler’s head|Da raʾs al-jāthī: la testa di Ercole, inginocchiato.|From raʾs al-jāthī: the head of Hercules, kneeling.
Rastaban|ar|رَأْس ٱلثُّعْبَان|la testa del serpente|the serpent’s head|Da raʾs al-thuʿbān: la testa del Drago.|From raʾs al-thuʿbān: the Dragon’s head.
Nihal|ar|النِّهَال|i cammelli che bevono|the camels drinking|Da al-nihāl.|From al-nihāl.
Imai|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Paikauhale|pa||||Nome hawaiano, adottato dall’IAU.|A Hawaiian name, adopted by the IAU.
Kaus Borealis|ar|قَوْس|l’arco del nord|the northern bow|Arabo qaws «arco» e latino borealis «settentrionale».|Arabic qaws “bow” and Latin borealis “northern”.
Algenib|ar|الجنب|il fianco|the flank|Da al-janb.|From al-janb.
Alcyone|gr|Ἀλκυόνη|Alcione|Alcyone|La più luminosa delle Pleiadi, figlia di Atlante.|The brightest of the Pleiades, a daughter of Atlas.
Vindemiatrix|la|Vindēmiātrix|la vendemmiatrice|the grape-gatherer|Sorgeva all’inizio della vendemmia.|It rose when the grape harvest began.
Deneb Algedi|ar|ذَنَب ٱلْجَدْي|la coda della capra|the goat’s tail|Da dhanab al-jady.|From dhanab al-jady.
Fawaris|ar|الفَوَارِس|i cavalieri|the horsemen|Da al-fawāris.|From al-fawāris.
Albaldah|ar|البَلْدَة|la città|the town|Da al-balda.|From al-balda.
Gomeisa|ar|الغُمَيْصَاء|dagli occhi cisposi|the bleary-eyed|Da al-ghumayṣāʾ.|From al-ghumayṣāʾ.
Cor Caroli|la|Cor Caroli|il cuore di Carlo|Charles’s heart|Un omaggio al re d’Inghilterra Carlo, coniato nel Seicento.|A tribute to King Charles of England, coined in the 17th century.
Fang|zh|房|la stanza|the room|Dal cinese Fáng, una delle 28 «case» lunari.|From Chinese Fáng, one of the 28 lunar “mansions”.
Alniyat|ar|النِّيَاط|le arterie|the arteries|Da al-niyāṭ: i vasi che circondano il cuore dello Scorpione.|From al-niyāṭ: the vessels around the Scorpion’s heart.
Sadalsuud|ar|سَعْد ٱلسُّعُود|la fortuna delle fortune|the luck of lucks|Da saʿd al-suʿūd: la più fortunata delle stelle fortunate.|From saʿd al-suʿūd: the luckiest of the lucky stars.
Matar|ar|المطر|la pioggia|the rain|Da al-maṭar.|From al-maṭar.
Algorab|ar|الغراب|il corvo|the crow|Da al-ghurāb.|From al-ghurāb.
Sadalmelik|ar|سَعْد ٱلْمَلِك|la fortuna del re|the king’s luck|Da saʿd al-malik.|From saʿd al-malik.
Zaurak|ar|الزَّوْرَق|la barca|the boat|Da al-zawraq.|From al-zawraq.
Tianguan|zh|天關|la porta del cielo|the heavenly gate|Dal cinese Tiānguān.|From Chinese Tiānguān.
Ras Elased Australis|ar|رَأْس ٱلْأَسَد|la testa del leone, quella del sud|the lion’s head, the southern one|Da raʾs al-asad.|From raʾs al-asad.
Alnasl|ar|النَّصْل|la punta della freccia|the arrowhead|Da al-naṣl: la punta del beccuccio della «teiera» del Sagittario.|From al-naṣl: the tip of the spout of Sagittarius’s “teapot”.
Okab|ar|العُقَاب|l’aquila|the eagle|Da al-ʿuqāb.|From al-ʿuqāb.
Pherkad|ar|الفَرْقَد|il vitello|the calf|Da al-farqad.|From al-farqad.
Aldhanab|ar|الذَّنَب|la coda|the tail|Da al-dhanab.|From al-dhanab.
Furud|ar|الفُرُود|i solitari|the solitary ones|Da al-furūd.|From al-furūd.
Almaaz|ar|المَاعِز|la capra|the she-goat|Da al-māʿiz.|From al-māʿiz.
Albireo|ar||||Un nome medievale nato da un errore di traduzione: l’origine è incerta. È la doppia colorata più bella: una stella arancio e una azzurra.|A medieval name born of a translation slip: its origin is uncertain. It is the loveliest coloured double: one orange star, one blue.
Dabih|ar|الذَّابِح|il macellaio|the slaughterer|Da saʿd al-dhābiḥ, «la fortuna di chi sacrifica».|From saʿd al-dhābiḥ, “the luck of the sacrificer”.
Mebsuta|ar|المَبْسُوطَة|la zampa distesa|the outstretched paw|Da al-mabsūṭa.|From al-mabsūṭa.
Tania Australis|ar|القَفْزَة|il secondo salto, del sud|the second leap, southern|Da al-qafza al-thāniya: gli arabi vedevano tre balzi di una gazzella.|From al-qafza al-thāniya: Arabs saw three leaps of a gazelle.
Wazn|ar|الوَزْن|il peso|the weight|Da al-wazn.|From al-wazn.
Talitha|ar|القَفْزَة|il terzo salto|the third leap|Da al-qafza al-thālitha.|From al-qafza al-thālitha.
Aldhibah|ar|الذِّئْبَة|la lupa|the she-wolf|Da al-dhiʾba.|From al-dhiʾba.
Haedus|la|Haedus|il capretto|the kid|Latino haedus: i capretti portati dall’Auriga.|Latin haedus: the kids carried by the Charioteer.
Errai|ar|الرَّاعِي|il pastore|the shepherd|Da al-rāʿī.|From al-rāʿī.
Yed Posterior|ar|يَد|la mano di dietro|the hind hand|Arabo yad «mano» e latino posterior «posteriore».|Arabic yad “hand” and Latin posterior “hind”.
Alfirk|ar|الفِرْق|il gregge|the flock|Da al-firq.|From al-firq.
Brachium|la|Brachium|il braccio|the arm|Latino brachium.|Latin brachium.
Sulafat|ar|السُّلَحْفَاة|la tartaruga|the tortoise|Da al-sulaḥfāt: la Lira era anche una tartaruga.|From al-sulaḥfāt: the Lyre was also a tortoise.
Skat|ar|السَّاق|lo stinco|the shin|Da al-sāq.|From al-sāq.
Edasich|ar|الضَّبْع|la iena|the hyena|Da al-ḍabʿ.|From al-ḍabʿ.
Propus|gr|πρόπους|il piede anteriore|the forefoot|Dal greco.|From Greek.
Megrez|ar|المَغْرِز|la radice della coda|the base of the tail|Da al-maghriz.|From al-maghriz.
Alzirr|ar|الزِّرّ|il bottone|the button|Da al-zirr.|From al-zirr.
Muscida|la|Muscida|il muso|the muzzle|Latino.|Latin.
Ashlesha|sa|आश्लेषा|l’abbracciante|the embracer|Sanscrito Āśleṣā: il nome di una «casa lunare» indiana.|Sanskrit Āśleṣā: the name of an Indian lunar mansion.
Meissa|ar|المَيْسَان|la splendente|the shining one|Da al-maysān.|From al-maysān.
Homam|ar|الهَمَام|l’eroe|the hero|Da al-humām: la fortuna dell’eroe.|From al-humām: the luck of the hero.
Mothallah|ar|المُثَلَّث|il triangolo|the triangle|Da al-muthallath.|From al-muthallath.
Adhafera|ar|الضَّفِيرَة|la treccia|the braid|Da al-ḍafīra.|From al-ḍafīra.
Tania Borealis|ar|القَفْزَة|il secondo salto, del nord|the second leap, northern|Da al-qafza al-thāniya.|From al-qafza al-thāniya.
Kaffaljidhma|ar|كَفّ ٱلْجَذْمَاء|la mano mozza|the cut-off hand|Da kaff al-jadhmāʾ.|From kaff al-jadhmāʾ.
Nganurganity|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Alula Borealis|ar|الأُولَى|il primo salto, del nord|the first leap, northern|Da al-qafza al-ūlā.|From al-qafza al-ūlā.
Nekkar|ar|البَقَّار|il mandriano|the herdsman|Da al-baqqār.|From al-baqqār.
Wasat|ar|الوَسَط|il centro|the middle|Da al-wasaṭ.|From al-wasaṭ.
Rana|la|Rana|la rana|the frog|Latino rana.|Latin rana.
Sheliak|ar|الشِّلْيَاق|la lira|the lyre|Da al-shilyāq.|From al-shilyāq.
Biham|ar|البُهَام|i due agnelli|the two lambs|Da al-bihām.|From al-bihām.
Ain|ar|العَيْن|l’occhio|the eye|Da al-ʿayn: l’occhio del Toro.|From al-ʿayn: the Bull’s eye.
Tarf|ar|الطَّرْف|lo sguardo|the glance|Da al-ṭarf.|From al-ṭarf.
Algedi|ar|الجَدْي|la capra|the goat|Da al-jady.|From al-jady.
Zavijava|ar|زَاوِيَة ٱلْعَوَّاء|l’angolo dell’abbaiatore|the corner of the barker|Da zāwiyat al-ʿawwāʾ.|From zāwiyat al-ʿawwāʾ.
Ginan|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Bharani|sa|भरणी|colei che porta|the bearer|Sanscrito Bharaṇī: una «casa lunare» indiana.|Sanskrit Bharaṇī: an Indian lunar mansion.
Alpherg|ar|الفَرْغ|l’ansa del secchio|the bucket’s spout|Da al-fargh.|From al-fargh.
Atlas|gr|Ἄτλας|Atlante|Atlas|Il titano che regge il cielo, padre delle Pleiadi.|The Titan who holds up the sky, father of the Pleiades.
Rotanev|la||Venator al contrario|Venator, backwards|«Venator» (cacciatore) letto al contrario: lo scherzo di Niccolò Cacciatore, assistente di Piazzi a Palermo, che si firmò così nel catalogo del 1814.|“Venator” (hunter) read backwards: the joke of Niccolò Cacciatore, Piazzi’s assistant in Palermo, who signed the 1814 catalogue that way.
Prima Hyadum|la|Prima Hyadum|la prima delle Iadi|the first of the Hyades|Latino.|Latin.
Nusakan|ar|النَّسَقَان|i due allineati|the two in line|Da al-nasaqān.|From al-nasaqān.
Thuban|ar|الثُّعْبَان|il serpente|the serpent|Da al-thuʿbān. Era la stella polare al tempo delle piramidi, circa 2700 a.C.|From al-thuʿbān. It was the pole star in the time of the pyramids, around 2700 BC.
Fulu|zh||||Dal cinese.|From Chinese.
Nashira|ar|نَاشِرَة|colei che porta buone notizie|the bearer of good news|Da saʿd al-nāshira.|From saʿd al-nāshira.
Alshain|ar|الشَّاهِين|il falco|the falcon|Da al-shāhīn.|From al-shāhīn.
Ran|ot||la dea del mare|goddess of the sea|Dalla mitologia norrena: Rán è la dea che prende i marinai nella sua rete.|From Norse mythology: Rán is the goddess who takes sailors in her net.
Electra|gr|Ἠλέκτρα|Elettra|Electra|Una delle sette sorelle Pleiadi.|One of the seven Pleiad sisters.
Baten Kaitos|ar|بَطْن قَيْطُس|il ventre della balena|the whale’s belly|Da baṭn qayṭus.|From baṭn qayṭus.
Sualocin|la||Nicolaus al contrario|Nicolaus, backwards|«Nicolaus» letto al contrario: l’altro scherzo di Cacciatore (in latino, Nicolaus Venator).|“Nicolaus” read backwards: Cacciatore’s other joke (in Latin, Nicolaus Venator).
Albali|ar|البَالِع|l’ingoiatore|the swallower|Da al-bāliʿ.|From al-bāliʿ.
Praecipua|la|Praecipua|la principale|the chief|Latino.|Latin.
Dalim|ar|الظَّلِيم|lo struzzo|the ostrich|Da al-ẓalīm.|From al-ẓalīm.
Alrescha|ar|الرِّشَاء|la corda|the cord|Da al-rishāʾ: il nodo che lega i due Pesci.|From al-rishāʾ: the knot that binds the two Fishes.
Marfik|ar|المِرْفَق|il gomito|the elbow|Da al-mirfaq.|From al-mirfaq.
Atik|ar|العَاتِق|la spalla|the shoulder|Da al-ʿātiq.|From al-ʿātiq.
Sceptrum|la|Sceptrum|lo scettro|the sceptre|Latino.|Latin.
Sadachbia|ar|سَعْد ٱلْأَخْبِيَة|la fortuna delle tende|the luck of the tents|Da saʿd al-akhbiya.|From saʿd al-akhbiya.
Maia|gr|Μαῖα|Maia|Maia|La più antica delle Pleiadi, madre di Ermes.|The eldest of the Pleiades, mother of Hermes.
Iklil|ar|الإِكْلِيل|la corona|the crown|Da al-iklīl.|From al-iklīl.
Rasalas|ar|رَأْس ٱلْأَسَد|la testa del leone|the lion’s head|Da raʾs al-asad.|From raʾs al-asad.
Zaniah|ar|الزَّاوِيَة|l’angolo|the corner|Da al-zāwiya.|From al-zāwiya.
Ukdah|ar|العُقْدَة|il nodo|the knot|Da al-ʿuqda.|From al-ʿuqda.
Zubenelhakrabi|ar|الزُّبَانَى ٱلْعَقْرَب|l’artiglio dello scorpione|the scorpion’s claw|Da al-zubānā al-ʿaqrab.|From al-zubānā al-ʿaqrab.
Kitalpha|ar|قِطْعَة ٱلْفَرَس|un pezzo di cavallo|a piece of the horse|Da qiṭʿat al-faras.|From qiṭʿat al-faras.
Wurren|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Asellus Australis|la|Asellus Australis|l’asinello del sud|the southern little donkey|Con Asellus Borealis sta ai lati del Presepe (M44): gli asinelli alla mangiatoia.|With Asellus Borealis it flanks the Beehive (M44): the little donkeys at the manger.
Arkab Prior|ar|العُرْقُوب|il tendine|the tendon|Da al-ʿurqūb.|From al-ʿurqūb.
Rukbat|ar|رُكْبَة|il ginocchio|the knee|Da rukbat al-rāmī.|From rukbat al-rāmī.
Menkib|ar|مَنْكِب|la spalla|the shoulder|Da mankib.|From mankib.
Alcor|ar|الخَوَّار|il debole|the faint one|Da al-khawwār. Vederla accanto a Mizar era la prova di una buona vista.|From al-khawwār. Seeing it beside Mizar was a test of good eyesight.
Jabbah|ar|الجَبْهَة|la fronte|the forehead|Da al-jabha.|From al-jabha.
Mekbuda|ar|المَقْبُوضَة|la zampa contratta|the clenched paw|Da al-maqbūḍa.|From al-maqbūḍa.
Alchiba|ar|الخِبَاء|la tenda|the tent|Da al-khibāʾ.|From al-khibāʾ.
Aldulfin|ar|الدُّلْفِين|il delfino|the dolphin|Da al-dulfīn.|From al-dulfīn.
Beid|ar|البَيْض|le uova|the eggs|Da al-bayḍ.|From al-bayḍ.
Syrma|gr|σύρμα|lo strascico|the train of a robe|Dal greco.|From Greek.
Alkes|ar|الكَأْس|la tazza|the cup|Da al-kaʾs.|From al-kaʾs.
Gudja|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Titawin|ot||la città di Tétouan|the city of Tétouan|Un nome berbero della città di Tétouan, in Marocco, scelto dal pubblico nel concorso IAU del 2015.|A Berber name for the city of Tétouan, in Morocco, chosen by the public in the 2015 IAU contest.
Zhang|zh|張|la rete distesa|the spread net|Dal cinese Zhāng, una delle 28 «case» lunari.|From Chinese Zhāng, one of the 28 lunar “mansions”.
Meridiana|la||la meridiana|the sundial|Latino.|Latin.
Merope|gr|Μερόπη|Merope|Merope|Una delle Pleiadi, quella che sposò un mortale.|One of the Pleiades, who married a mortal.
Kang|zh|亢|il collo|the neck|Dal cinese Kàng, una delle 28 «case» lunari.|From Chinese Kàng, one of the 28 lunar “mansions”.
Xuange|zh|玄戈|la lancia scura|the dark spear|Dal cinese Xuángē.|From Chinese Xuángē.
Chara|gr|χαρά|la gioia|joy|Dal greco charā.|From Greek charā.
Alsciaukat|ar|الشَّوْكَة|la spina|the thorn|Da al-shawka.|From al-shawka.
Torcular|la|Torcular|il torchio|the wine press|Latino.|Latin.
Acubens|ar|الزُّبَانَة|la chela|the claw|Da al-zubāna.|From al-zubāna.
Alkalurops|gr|καλαῦροψ|il bastone del pastore|the shepherd’s staff|Dal greco kalaûrops.|From Greek kalaûrops.
Alterf|ar|الطَّرْف|lo sguardo|the glance|Da al-ṭarf.|From al-ṭarf.
Diadem|gr|διάδημα|il diadema|the diadem|Dal greco: la Chioma di Berenice.|From Greek: Berenice’s Hair.
Guniibuu|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Alula Australis|ar|الأُولَى|il primo salto, del sud|the first leap, southern|Da al-qafza al-ūlā.|From al-qafza al-ūlā.
Botein|ar|البُطَيْن|la pancia|the little belly|Da al-buṭayn.|From al-buṭayn.
Yildun|ot||la stella|the star|Dal turco yıldız, «stella».|From Turkish yıldız, “star”.
Sham|ar|سَهْم|la freccia|the arrow|Da sahm: la costellazione è la Freccia.|From sahm: the constellation is the Arrow.
Anser|la|Anser|l’oca|the goose|Latino anser.|Latin anser.
Minchir|ar|المِنْخَر|il becco|the nostril|Da al-minkhar.|From al-minkhar.
Fumalsamakah|ar|فَم ٱلسَّمَكَة|la bocca del pesce|the fish’s mouth|Da fam al-samaka.|From fam al-samaka.
Lilii Borea|la|Lilii Borea|il giglio del nord|the northern lily|Latino.|Latin.
Alya|ar|الأَلْيَة|la coda grassa|the fat tail|Da al-alya.|From al-alya.
Asellus Borealis|la|Asellus Borealis|l’asinello del nord|the northern little donkey|Latino.|Latin.
Tegmine|la|Tegmen|la copertura|the cover|Latino tegmen.|Latin tegmen.
Bunda|au||||Nome di tradizione aborigena australiana, adottato dall’IAU.|A name from an Australian Aboriginal tradition, adopted by the IAU.
Terebellum|la|Terebellum|il succhiello|the gimlet|Latino terebellum.|Latin terebellum.
Ainalrami|ar|عَيْن ٱلرَّامِي|l’occhio dell’arciere|the archer’s eye|Da ʿayn al-rāmī.|From ʿayn al-rāmī.
Adhil|ar|الذَّيْل|l’orlo della veste|the hem of the robe|Da al-dhayl.|From al-dhayl.
Jishui|zh|積水|l’acqua accumulata|gathered water|Dal cinese Jīshuǐ.|From Chinese Jīshuǐ.
Felis|la|Felis|il gatto|the cat|Latino felis.|Latin felis.
Marsic|ar|المَرْسِق|il polso|the wrist|Da al-mirsaq.|From al-mirsaq.
Chalawan|ot||il re dei coccodrilli|the crocodile king|Dalla letteratura popolare thailandese. Nome scelto dal pubblico della Thailandia nel concorso IAU del 2015.|From Thai folk literature. Name chosen by the public of Thailand in the 2015 IAU contest.
Situla|la|Situla|il secchio|the bucket|Latino situla.|Latin situla.
Pleione|gr|Πλειόνη|Pleione|Pleione|La madre delle Pleiadi.|The mother of the Pleiades.
Cervantes|mo||Miguel de Cervantes|Miguel de Cervantes|Per l’autore del Don Chisciotte, scelto dal pubblico di Spagna nel concorso IAU del 2015.|For the author of Don Quixote, chosen by the public of Spain in the 2015 IAU contest.
Revati|sa|रेवती|la ricca|the wealthy one|Sanscrito Revatī: una «casa lunare» indiana.|Sanskrit Revatī: an Indian lunar mansion.
Veritate|la|Veritate|la verità|truth|Dal latino. Nome scelto dal pubblico nel concorso IAU del 2015.|From Latin. Name chosen by the public in the 2015 IAU contest.
Taiyi|zh|太乙|il Grande Uno|the Great One|Dal cinese Tàiyǐ.|From Chinese Tàiyǐ.
Intercrus|la|Intercrus|tra le gambe|between the legs|Dal latino inter + crus. Nome scelto dal pubblico nel concorso IAU del 2015.|From Latin inter + crus. Name chosen by the public in the 2015 IAU contest.
La Superba|la|La Superba|la superba|the superb one|La chiamò così Angelo Secchi nell’Ottocento: è una delle stelle più rosse del cielo.|Angelo Secchi gave it this name in the 19th century: it is one of the reddest stars in the sky.
Tianyi|zh|天乙|l’Unico del cielo|the Heavenly One|Dal cinese Tiānyǐ.|From Chinese Tiānyǐ.
Celaeno|gr|Κελαινώ|la scura|the dark one|Una delle sette sorelle Pleiadi.|One of the seven Pleiad sisters.
Polaris Australis|la|Polaris Australis|la polare del sud|the southern pole star|Il polo sud celeste ha una stella polare debole (magnitudine 5,4).|The south celestial pole has a faint pole star (magnitude 5.4).
Helvetios|la|Helvetios|gli Elvezi|the Helvetii|Il popolo che abitava la Svizzera. Nome scelto dal pubblico svizzero nel 2015 per la prima stella con un pianeta (51 Pegasi).|The people who lived in Switzerland. Chosen by the Swiss public in 2015 for the first star found with a planet (51 Pegasi).
Musica|la|Musica|la musica|music|Dal latino musica. Nome scelto nel concorso IAU del 2015.|From Latin musica. Name chosen in the 2015 IAU contest.
Alrakis|ar|الرَّاقِص|il danzatore|the dancer|Da al-rāqiṣ.|From al-rāqiṣ.
Asterope|gr|Ἀστερόπη|Asterope|Asterope|Una delle Pleiadi.|One of the Pleiades.
Tonatiuh|am|Tonatiuh|il Sole|the Sun|Dal nahuatl: il dio del Sole degli Aztechi. Nome scelto dal pubblico del Messico.|From Nahuatl: the Aztec sun god. Name chosen by the public of Mexico.
Piautos|gr||||Dal greco.|From Greek.
Copernicus|mo||Niccolò Copernico|Nicolaus Copernicus|Per l’astronomo che spostò la Terra dal centro. Scelto per 55 Cancri nel concorso IAU del 2015.|For the astronomer who moved the Earth from the centre. Chosen for 55 Cancri in the 2015 IAU contest.
Xihe|zh|羲和|la conducente del Sole|the Sun’s charioteer|Dal cinese Xīhé: nella mitologia, la dea che guida il carro del Sole.|From Chinese Xīhé: in myth, the goddess who drives the Sun’s chariot.
Citalá|am||la stella|the star|Dalla lingua nahuat (El Salvador): «stella».|From the Nahuat language (El Salvador): “star”.
Chechia|mo||il berretto rosso|the red cap|Per il berretto tradizionale tunisino. Nome scelto dal pubblico della Tunisia.|For the traditional Tunisian cap. Name chosen by the public of Tunisia.
Formosa|la|Formosa|la bella|the beautiful one|Dal portoghese «bella»: il vecchio nome di Taiwan.|From Portuguese “beautiful”: the old name of Taiwan.
Mira|la|Mira|la meravigliosa|the wonderful one|La chiamò così Hevelius. Fu la prima variabile periodica scoperta (Fabricius, 1596): varia da 3 a 9 in circa 332 giorni.|Hevelius named it so. It was the first periodic variable discovered (Fabricius, 1596): it varies from 3 to 9 in about 332 days.
Kamuy|ot||il dio, lo spirito|god, spirit|Dalla lingua ainu del Giappone. Nome scelto dal pubblico giapponese nel concorso IAU del 2019.|From the Ainu language of Japan. Name chosen by the Japanese public in the 2019 IAU contest.
Baekdu|ot||la montagna Baekdu|Mount Baekdu|La montagna sacra della Corea. Scelto dal pubblico coreano nel concorso IAU del 2019.|Korea’s sacred mountain. Chosen by the Korean public in the 2019 IAU contest.
Tupã|am||il dio del tuono|the god of thunder|Dal guaraní: la divinità del tuono. Scelto dal pubblico brasiliano nel 2019.|From Guaraní: the deity of thunder. Chosen by the Brazilian public in 2019.
Tupi|am||il popolo Tupi|the Tupi people|Un popolo indigeno del Brasile. Scelto dal pubblico brasiliano nel 2019.|An indigenous people of Brazil. Chosen by the Brazilian public in 2019.
Hunahpú|am||uno dei gemelli eroi|one of the hero twins|Dal maya k’iche’: il gemello eroe del Popol Vuh. Scelto dal pubblico del Guatemala nel 2019.|From K’iche’ Maya: a hero twin of the Popol Vuh. Chosen by the public of Guatemala in 2019.
Axólotl|am||l’axolotl|the axolotl|Dal nahuatl: l’anfibio simbolo del Messico. Scelto dal pubblico messicano nel 2019.|From Nahuatl: the amphibian symbol of Mexico. Chosen by the Mexican public in 2019.
Ogma|mo||Ogma|Ogma|Una divinità della mitologia irlandese. Scelto dal pubblico irlandese nel 2019.|A god of Irish mythology. Chosen by the Irish public in 2019.
Liesma|mo||la fiamma|the flame|Dal lettone. Scelto dal pubblico della Lettonia nel 2019.|From Latvian. Chosen by the public of Latvia in 2019.
Aniara|mo||Aniara|Aniara|Per il poema di fantascienza svedese di Harry Martinson. Scelto dal pubblico svedese nel 2019.|For Harry Martinson’s Swedish science-fiction poem. Chosen by the Swedish public in 2019.
Stribor|mo||Stribor|Stribor|Una divinità slava. Scelto dal pubblico croato nel 2019.|A Slavic deity. Chosen by the Croatian public in 2019.
Hunor|mo||Hunor|Hunor|Un eroe delle leggende ungheresi. Scelto dal pubblico ungherese nel 2019.|A hero of Hungarian legend. Chosen by the Hungarian public in 2019.
Uruk|mo||Uruk|Uruk|L’antica città mesopotamica. Scelto dal pubblico iracheno nel 2019.|The ancient Mesopotamian city. Chosen by the Iraqi public in 2019.
Ebla|mo||Ebla|Ebla|L’antica città della Siria. Scelto dal pubblico siriano nel 2019.|The ancient city in Syria. Chosen by the Syrian public in 2019.
Alasia|mo||Alasia|Alasia|L’antico nome di Cipro. Scelto dal pubblico cipriota nel 2019.|The ancient name of Cyprus. Chosen by the Cypriot public in 2019.
Sharjah|mo||Sharjah|Sharjah|Una città degli Emirati Arabi. Scelto dal pubblico degli Emirati nel 2019.|A city in the United Arab Emirates. Chosen by the Emirati public in 2019.
Kaveh|pe||Kaveh|Kaveh|L’eroe fabbro del poema persiano Shahnameh. Scelto dal pubblico iraniano nel 2019.|The blacksmith hero of the Persian Shahnameh. Chosen by the Iranian public in 2019.
Tarazed|pe|شاهین ترازو|il falco della bilancia|the falcon of the balance|Dal persiano shāhīn-i tarāzū.|From Persian shāhīn-i tarāzū.
Lusitânia|mo||Lusitania|Lusitania|Il nome romano del Portogallo. Scelto dal pubblico portoghese nel 2019.|The Roman name of Portugal. Chosen by the Portuguese public in 2019.
Nervia|mo||i Nervi|the Nervii|Un popolo celtico del Belgio. Scelto dal pubblico belga nel 2019.|A Celtic people of Belgium. Chosen by the Belgian public in 2019.
Amadioha|mo||il dio del tuono|the god of thunder|Dalla lingua igbo: il dio del tuono. Scelto dal pubblico nigeriano nel 2019.|From Igbo: the god of thunder. Chosen by the Nigerian public in 2019.
Gakyid|ot||la felicità|happiness|Dal dzongkha del Bhutan. Scelto dal pubblico bhutanese nel 2019.|From Bhutan’s Dzongkha. Chosen by the Bhutanese public in 2019.
Sagarmatha|ot||la fronte del cielo|forehead of the sky|Il nome nepalese dell’Everest. Scelto dal pubblico nepalese nel 2019.|The Nepali name of Everest. Chosen by the Nepali public in 2019.
Cocibolca|am||il lago Cocibolca|Lake Cocibolca|Il nome indigeno del lago del Nicaragua. Scelto dal pubblico nicaraguense nel 2019.|The indigenous name of Lake Nicaragua. Chosen by the Nicaraguan public in 2019.
Ayeyarwady|ot||il fiume Ayeyarwady|the Ayeyarwady river|Il grande fiume del Myanmar. Scelto dal pubblico birmano nel 2019.|Myanmar’s great river. Chosen by the Burmese public in 2019.
Poerava|pa||la perla nera|the black pearl|Dal maori delle Isole Cook. Scelto dal pubblico di quelle isole nel 2019.|From Cook Islands Māori. Chosen by the public of those islands in 2019.
Macondo|am||Macondo|Macondo|Il villaggio immaginario di «Cent’anni di solitudine». Scelto dal pubblico colombiano nel 2019.|The imaginary village of “One Hundred Years of Solitude”. Chosen by the Colombian public in 2019.
Citadelle|mo||la Cittadella|the Citadelle|La fortezza di Haiti. Scelto dal pubblico haitiano nel 2019.|Haiti’s fortress. Chosen by the Haitian public in 2019.
Hoggar|ot||l’Hoggar|the Hoggar|Il massiccio montuoso del Sahara algerino. Scelto dal pubblico algerino nel 2019.|The mountain massif of the Algerian Sahara. Chosen by the Algerian public in 2019.
Lionrock|mo||la Roccia del Leone|Lion Rock|Il monte simbolo di Hong Kong. Scelto dal pubblico di Hong Kong nel 2019.|The mountain that symbolises Hong Kong. Chosen by Hong Kong’s public in 2019.
Arcalís|mo||Arcalís|Arcalís|Una località di Andorra. Scelto dal pubblico andorrano nel 2019.|A place in Andorra. Chosen by the Andorran public in 2019.
Lucilinburhuc|mo||Lussemburgo|Luxembourg|Il nome antico di Lussemburgo. Scelto dal pubblico lussemburghese nel 2019.|The old name of Luxembourg. Chosen by the Luxembourgish public in 2019.
Mouhoun|ot||il fiume Mouhoun|the Mouhoun river|Il Volta Nero, in Burkina Faso. Scelto dal pubblico di quel paese nel 2019.|The Black Volta, in Burkina Faso. Chosen by that country’s public in 2019.
Pincoya|am||la Pincoya|the Pincoya|Una figura del mito cileno di Chiloé. Scelto dal pubblico cileno nel 2019.|A figure of the myths of Chiloé, in Chile. Chosen by the Chilean public in 2019.
Añañuca|am||l’añañuca|the añañuca|Un fiore del deserto cileno, in lingua mapuche. Scelto dal pubblico cileno nel 2019.|A flower of the Chilean desert, in Mapuche. Chosen by the Chilean public in 2019.
Ceibo|am||il ceibo|the ceibo|Il fiore nazionale dell’Uruguay. Scelto dal pubblico uruguaiano nel 2019.|Uruguay’s national flower. Chosen by the Uruguayan public in 2019.
Felixvarela|mo||Félix Varela|Félix Varela|Un pensatore cubano dell’Ottocento. Scelto dal pubblico cubano nel 2019.|A 19th-century Cuban thinker. Chosen by the Cuban public in 2019.
Rosalíadecastro|mo||Rosalía de Castro|Rosalía de Castro|La poetessa galiziana. Scelto dal pubblico spagnolo nel 2019.|The Galician poet. Chosen by the Spanish public in 2019.
Illyrian|mo||illirico|Illyrian|Dal popolo antico dei Balcani. Scelto dal pubblico albanese nel 2019.|From the ancient people of the Balkans. Chosen by the Albanian public in 2019.
Buna|mo||il fiume Buna|the Buna river|Il fiume che segna il confine dell’Albania. Scelto dal pubblico albanese nel 2019.|The river on Albania’s border. Chosen by the Albanian public in 2019.
Bubup|au||il bambino|the child|Dal boonwurrung, lingua aborigena dell’Australia. Scelto dal pubblico australiano nel 2019.|From Boonwurrung, an Aboriginal language of Australia. Chosen by the Australian public in 2019.
Matza|mo||la matzà|matzah|Il pane azzimo ebraico. Scelto dal pubblico israeliano nel 2019.|The Jewish unleavened bread. Chosen by the Israeli public in 2019.
Taiyangshou|zh|太陽守|il guardiano del Sole|the Sun’s guard|Dal cinese Tàiyángshǒu.|From Chinese Tàiyángshǒu.
Fuyue|zh|傅說|Fu Yue|Fu Yue|Dal cinese Fùyuè: un ministro leggendario della dinastia Shang, che la tradizione ha messo in cielo.|From Chinese Fùyuè: a legendary minister of the Shang dynasty, whom tradition set in the sky.
Chamukuy|am||||Nome di origine maya, adottato dall’IAU.|A name of Maya origin, adopted by the IAU.
Taygeta|gr|Ταϋγέτη|Taigete|Taygete|Una delle sette Pleiadi.|One of the seven Pleiades.
Secunda Hyadum|la|Secunda Hyadum|la seconda delle Iadi|the second of the Hyades|Latino.|Latin.
Arkab Posterior|ar|العُرْقُوب|il tendine di dietro|the hind tendon|Da al-ʿurqūb.|From al-ʿurqūb.
Keid|ar|القَيْض|il guscio d’uovo|the eggshell|Da al-qayḍ. Nei racconti di Star Trek il pianeta Vulcano gira attorno a questa stella.|From al-qayḍ. In Star Trek lore the planet Vulcan orbits this star.
Fafnir|ot||il drago|the dragon|Dalla mitologia norrena: il drago ucciso da Sigurd. Nome scelto dal pubblico nel concorso IAU del 2015.|From Norse mythology: the dragon slain by Sigurd. Name chosen by the public in the 2015 IAU contest.
Acamar|ar|آخِر ٱلنَّهْر|la fine del fiume|the end of the river|Stessa radice di Achernar: ākhir al-nahr. Per secoli l’Eridano è finito qui, a θ Eridani; solo più tardi il fiume fu allungato fino ad Achernar.|Same root as Achernar: ākhir al-nahr. For centuries Eridanus ended here, at θ Eridani; only later was the river extended to Achernar.
Aladfar|ar|الأظفار|gli artigli|the talons|Da al-aẓfār: sono gli artigli dell’aquila che piomba in picchiata, la Lira di Vega.|From al-aẓfār: the talons of the eagle that swoops down, the Lyre of Vega.
Alkaphrah|ar|القَفْزَة|il balzo|the leap|Da al-qafzah: gli arabi vedevano nell’Orsa Maggiore tre «balzi di gazzella», ciascuno segnato da una coppia di stelle.|From al-qafzah: Arab astronomers saw three “gazelle leaps” in Ursa Major, each marked by a pair of stars.
Sadalbari|ar|سَعْد ٱلْبَارِع|la fortunata dello splendido|the lucky one of the splendid|Da saʿd al-bāriʿ: una delle «stelle fortunate» (saʿd) di Pegaso e dell’Acquario.|From saʿd al-bāriʿ: one of the “lucky stars” (saʿd) of Pegasus and Aquarius.
Proxima Centauri|la|Proxima|la più vicina|the nearest|Latino proxima, «la più vicina»: è la stella più vicina al Sole, a 4,24 anni luce.|Latin proxima, “the nearest”: it is the star closest to the Sun, at 4.24 light-years.
Barnard's Star|as||Barnard|Barnard|Da Edward Emerson Barnard, che nel 1916 ne scoprì il moto: è la stella che si sposta più in fretta nel cielo (10 secondi d’arco l’anno).|After Edward Emerson Barnard, who found its motion in 1916: it moves faster across the sky than any other star (10 arcseconds a year).
Kapteyn's Star|as||Kapteyn|Kapteyn|Da Jacobus Kapteyn, l’astronomo olandese che la individuò nel 1897 per il suo grande moto proprio.|After Jacobus Kapteyn, the Dutch astronomer who spotted it in 1897 for its large proper motion.
Wolf 359|as||Wolf|Wolf|Da Max Wolf, astronomo di Heidelberg: è una nana rossa a 7,9 anni luce.|After Max Wolf of Heidelberg: a red dwarf 7.9 light-years away.
Lalande 21185|as||Lalande|Lalande|Da Jérôme Lalande, che la catalogò nel 1801: è una nana rossa a 8,3 anni luce.|After Jérôme Lalande, who catalogued it in 1801: a red dwarf 8.3 light-years away.
Luyten's Star|as||Luyten|Luyten|Da Willem Luyten, specialista delle stelle con grande moto proprio.|After Willem Luyten, a specialist in high-proper-motion stars.
Van Maanen's Star|as||Van Maanen|Van Maanen|Da Adriaan van Maanen: è la nana bianca solitaria più vicina.|After Adriaan van Maanen: the nearest solitary white dwarf.
Kruger 60|as||Krüger|Krüger|Da Adalbert Krüger, di Kiel: due nane rosse che si girano attorno.|After Adalbert Krüger of Kiel: two red dwarfs orbiting each other.
Groombridge 1830|as||Groombridge|Groombridge|Da Stephen Groombridge, che ne misurò la posizione: una stella molto veloce.|After Stephen Groombridge, who measured its position: a very fast star.
`;

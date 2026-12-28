/* İçerik: harfler, tecvid kuralları. Sureler sureler.json, harf sesleri ses/harfler.json içinde. */
/* [harf, ad, sonrakine bağlanır mı, mahreç bölgesi (cizim.js/BOLGE), tarif, hece ünsüzü, ünlüler] */
const HARFLER = [
['ا','Elif',0,0,'Boğazın en dibinden gelir. Harekesiz elif kendinden önceki sesi uzatır, harekeli elif hemze gibi okunur.','','e i ü'],
['ب','Be',1,8,'İki dudak kapanıp açılırken çıkar.','b','e i ü'],
['ت','Te',1,6,'Dil ucu üst ön dişlerin köküne değer. İnce bir t sesidir.','t','e i ü'],
['ث','Se',1,7,'Dil ucu üst ön dişlerin ucuna değer. Peltek s sesidir.','s','e i ü'],
['ج','Cim',1,4,'Dilin ortası üst damağa değer.','c','e i ü'],
['ح','Ha',1,1,'Boğazın ortasından, hırıltısız ve sıkıca çıkar.','h','a i u'],
['خ','Hı',1,2,'Boğazın ağza yakın yerinden, hırıltıyla ve kalın çıkar.','h','a ı u'],
['د','Dal',0,6,'Dil ucu üst ön dişlerin köküne değer. Tok bir d sesidir.','d','e i ü'],
['ذ','Zel',0,7,'Dil ucu üst ön dişlerin ucuna değer. Peltek z sesidir.','z','e i ü'],
['ر','Ra',0,6,'Dil ucu damağın önüne hafifçe vurup titrer.','r','a i u'],
['ز','Ze',0,6,'Dil ucu ön dişlere yaklaşır. Titreşimli z sesidir.','z','e i ü'],
['س','Sin',1,6,'Dil ucu ön dişlere yaklaşır. İnce, ıslıklı s sesidir.','s','e i ü'],
['ش','Şın',1,4,'Dilin ortası damağa yaklaşır, ses ağza yayılır.','ş','e i ü'],
['ص','Sad',1,6,'Sin ile aynı yerden, dilin arkası damağa kalkarak kalın çıkar.','s','a ı u'],
['ض','Dad',1,5,'Dilin yan kenarı üst azı dişlerine değer. Kalın okunur.','d','a ı u'],
['ط','Tı',1,6,'Te ile aynı yerden, dilin arkası damağa yapışarak kalın çıkar.','t','a ı u'],
['ظ','Zı',1,7,'Zel ile aynı yerden, peltek ve kalın çıkar.','z','a ı u'],
['ع','Ayn',1,1,'Boğazın ortasından, boğaz hafifçe sıkılarak çıkar.','’','a i u'],
['غ','Ğayn',1,2,'Boğazın ağza yakın yerinden, yumuşak ve kalın çıkar.','ğ','a ı u'],
['ف','Fe',1,8,'Alt dudağın içi üst ön dişlerin ucuna değer.','f','e i ü'],
['ق','Kaf',1,3,'Dil kökü küçük dile değer. Kalın k sesidir.','k','a ı u'],
['ك','Kef',1,3,'Dil kökü, Kaf’ın biraz önünden damağa değer. İnce k sesidir.','k','e i ü'],
['ل','Lam',1,6,'Dil ucu ve ön kenarları üst diş etine değer.','l','e i ü'],
['م','Mim',1,8,'İki dudak kapanır, ses genizden de gelir.','m','e i ü'],
['ن','Nun',1,6,'Dil ucu üst diş etine değer, ses genizden gelir.','n','e i ü'],
['و','Vav',0,8,'Dudaklar yuvarlanır ve tam kapanmadan öne uzar.','v','e i ü'],
['ه','He',1,0,'Boğazın en dibinden, hafif bir nefesle çıkar.','h','e i ü'],
['ي','Ye',1,4,'Dilin ortası üst damağa yaklaşır.','y','e i ü']];
/* karıştırılan harfler: şekli veya sesi benzeyenler */
const BENZER = ['بتثني','جحخ','دذ','رز','سش','صض','طظ','عغ','فق','تط','سصث','هح','كق','ذزظ','اع','دض','وف','مبن','لا'];

/* renk sınıfı -> verideki kural adları */
const RENK = {
  med:['madd_2'], uzun:['madd_muttasil','madd_munfasil','madd_6','madd_246'],
  gunne:['ghunnah','idghaam_ghunnah','idghaam_shafawi'], ihfa:['ikhfa','ikhfa_shafawi'],
  iklab:['iqlab'], idgam:['idghaam_no_ghunnah','idghaam_mutajanisayn'], kal:['qalqalah'],
  sus:['hamzat_wasl','lam_shamsiyyah','silent'] };
const RENK_AD = {med:'1 elif uzar',uzun:'Daha uzun uzar',gunne:'Gunneli',ihfa:'İhfa',iklab:'İklab',idgam:'Gunnesiz idgam',kal:'Kalkale',sus:'Okunmaz'};
const IZHAR = /(?:ن\u0652|[\u064b-\u064d]\u0627?)[\u06d6-\u06db]* ?(?=[هحخعغ]|[اأ][\u064e-\u0650])/g;
const KAMERI = /(?:^ا\u064eل\u0652(?!ه)|(?<=(?:^| )(?:[وفكب][\u064e\u0650])?)ال\u0652)/g;
/* id, ad, ne zaman, nasıl, renk, [sure, ayet], kural adı veya desen, [en az, en çok] elif */
const TECVID = [
{g:'Uzatmalar', k:[
 ['tabii','Medd-i tabiî','Med harfinden (ا و ى) sonra hemze veya cezm yoksa','Ses 1 elif uzatılır.','med',[114,5],'madd_2',[1,1]],
 ['muttasil','Medd-i muttasıl','Med harfi ile hemze aynı kelimedeyse','4 elif uzatılır.','uzun',[110,1],'madd_muttasil',[4,4]],
 ['munfasil','Medd-i munfasıl','Kelime med harfiyle biter, sonraki kelime hemzeyle başlarsa','Genellikle 4 elif uzatılır.','uzun',[108,1],'madd_munfasil',[4,4]],
 ['lazim','Medd-i lâzım','Med harfinden sonra kalıcı cezm veya şedde gelirse','4 elif uzatılır.','uzun',[1,7],'madd_6',[4,4]],
 ['ariz','Medd-i ârız','Med harfinden sonraki harf, durulduğu için cezimli olursa','1 ile 4 elif arası uzatılır.','uzun',[1,2],'madd_246',[1,4]]]},
{g:'Sakin nun ve tenvin', k:[
 ['ihfa','İhfa','Cezimli nun veya tenvinden sonra 15 ihfa harfinden biri gelirse','Nun, genizden gizlenerek okunur.','ihfa',[113,2],'ikhfa'],
 ['izhar','İzhar','Cezimli nun veya tenvinden sonra boğaz harfi (ء ه ح خ ع غ) gelirse','Nun açıkça okunur.','izh',[112,4],IZHAR],
 ['iklab','İklab','Cezimli nun veya tenvinden sonra ب gelirse','Nun, mim sesine çevrilir.','iklab',[104,4],'iqlab'],
 ['mealgunne','İdgam-ı mea’l-gunne','Cezimli nun veya tenvinden sonra ي م ن و gelirse','Genizden ses verilerek sonraki harfe katılır.','gunne',[111,5],'idghaam_ghunnah'],
 ['bilagunne','İdgam-ı bilâ gunne','Cezimli nun veya tenvinden sonra ل veya ر gelirse','Genizden ses verilmeden sonraki harfe katılır.','idgam',[104,1],'idghaam_no_ghunnah']]},
{g:'Sakin mim', k:[
 ['dudakihfa','Dudak ihfası','Cezimli mimden sonra ب gelirse','Mim, dudakta gizlenerek gunneyle okunur.','ihfa',[105,4],'ikhfa_shafawi'],
 ['dudakidgam','Dudak idgamı','Cezimli mimden sonra bir mim daha gelirse','İkisi tek şeddeli mim gibi gunneyle okunur.','gunne',[106,4],'idghaam_shafawi']]},
{g:'Lâm-ı tarif', k:[
 ['semsi','İdgam-ı şemsiyye','ال takısı şemsî bir harfe gelirse','Lam okunmaz, sonraki harf şeddelenir.','idgam',[1,3],'lam_shamsiyyah'],
 ['kameri','İzhar-ı kameriyye','ال takısı kamerî bir harfe gelirse','Lam açıkça okunur.','izh',[101,1],KAMERI]]},
{g:'Ses özellikleri', k:[
 ['kalkale','Kalkale','ق ط ب ج د harfleri cezimliyse veya üzerinde durulursa','Harf hafifçe titretilerek okunur.','kal',[112,1],'qalqalah'],
 ['gunne','Şeddeli nun ve mim','Nun veya mim şeddeliyse','Ses genizde yaklaşık 1,5 elif tutulur.','gunne',[114,1],'ghunnah']]}];

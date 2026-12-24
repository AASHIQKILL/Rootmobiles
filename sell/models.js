'use strict';
/* Models shown on the Sell page. Newest first. To add a phone, add its name to the right list.
   Anything missing can still be typed in by the customer. */
window.ROOT_SELL = {
  Phones: {
    label:'Phone', art:'cat-phone', storageLabel:'Storage', storage:['32 GB','64 GB','128 GB','256 GB','512 GB','1 TB','2 TB'],
    brands: {
      Apple:['iPhone 18 Pro Max','iPhone 18 Pro','iPhone 17 Pro Max','iPhone 17 Pro','iPhone Air','iPhone 17','iPhone 17e','iPhone 16 Pro Max','iPhone 16 Pro','iPhone 16 Plus','iPhone 16','iPhone 16e','iPhone 15 Pro Max','iPhone 15 Pro','iPhone 15 Plus','iPhone 15','iPhone 14 Pro Max','iPhone 14 Pro','iPhone 14 Plus','iPhone 14','iPhone 13 Pro Max','iPhone 13 Pro','iPhone 13','iPhone 13 mini','iPhone 12 Pro Max','iPhone 12 Pro','iPhone 12','iPhone 12 mini','iPhone 11 Pro Max','iPhone 11 Pro','iPhone 11','iPhone SE (2022)','iPhone SE (2020)','iPhone XS Max','iPhone XS','iPhone XR','iPhone X'],
      Samsung:['Galaxy S26 Ultra','Galaxy S26+','Galaxy S26','Galaxy S26 FE','Galaxy S25 Ultra','Galaxy S25+','Galaxy S25','Galaxy S25 Edge','Galaxy S25 FE','Galaxy S24 Ultra','Galaxy S24+','Galaxy S24','Galaxy S24 FE','Galaxy S23 Ultra','Galaxy S23+','Galaxy S23','Galaxy S23 FE','Galaxy S22 Ultra','Galaxy S22+','Galaxy S22','Galaxy S21 FE','Galaxy Z Fold 7','Galaxy Z Flip 7','Galaxy Z Fold 6','Galaxy Z Flip 6','Galaxy Z Fold 5','Galaxy Z Flip 5','Galaxy A56 5G','Galaxy A55 5G','Galaxy A36 5G','Galaxy A35 5G','Galaxy A27 5G','Galaxy A26 5G','Galaxy M35 5G','Galaxy F55 5G'],
      OnePlus:['OnePlus 13','OnePlus 13R','OnePlus 13s','OnePlus 12','OnePlus 12R','OnePlus Open','OnePlus 11','OnePlus 11R','OnePlus 10 Pro','OnePlus 10T','OnePlus 10R','OnePlus 9 Pro','OnePlus 9','OnePlus Nord 5','OnePlus Nord 4','OnePlus Nord 3','OnePlus Nord CE 4','OnePlus Nord CE 3'],
      Vivo:['X300 Pro','X300','X300 FE','X200 Pro','X200','X200 FE','X100 Pro','X100','V80 5G','V70 Elite 5G','V70 FE 5G','V60','V50','V40 Pro','V40','V30 Pro','V30','V29','Y56 5G','Y31','T4 5G','T3 5G'],
      Oppo:['Find X8 Pro','Find X8','Reno 14 Pro','Reno 14','Reno 13 Pro','Reno 13','Reno 12 Pro','Reno 12','Reno 11 Pro','Reno 11','Reno 10 Pro','F35','F33 5G','F29 Pro','F27 Pro+','A3x'],
      Xiaomi:['Xiaomi 15 Ultra','Xiaomi 15','Xiaomi 14 Ultra','Xiaomi 14','Xiaomi 14 Civi','Xiaomi 13 Pro'],
      Redmi:['Redmi Note 14 Pro+','Redmi Note 14 Pro','Redmi Note 14','Redmi Note 13 Pro+','Redmi Note 13 Pro','Redmi Note 13','Redmi Note 12 Pro','Redmi 17','Redmi 15A 5G','Redmi 13C'],
      Google:['Pixel 10 Pro XL','Pixel 10 Pro','Pixel 10','Pixel 9 Pro XL','Pixel 9 Pro','Pixel 9','Pixel 9a','Pixel 8 Pro','Pixel 8','Pixel 8a','Pixel 7 Pro','Pixel 7','Pixel 7a','Pixel 6a'],
      Nothing:['Phone (4a)','Phone (3)','Phone (3a) Pro','Phone (3a)','Phone (2)','Phone (2a) Plus','Phone (2a)','Phone (1)','CMF Phone 2 Pro','CMF Phone 1'],
      Realme:['GT 7 Pro','GT 7','GT 6','GT 6T','Realme 14 Pro+','Realme 14 Pro','Realme 13 Pro+','Realme 12 Pro+','Narzo 70 Pro'],
      Motorola:['Edge 60 Pro','Edge 60 Fusion','Edge 50 Ultra','Edge 50 Pro','Edge 50 Fusion','Edge 40','Razr 60 Ultra','Razr 50 Ultra','G85','G84'],
      iQOO:['iQOO 13','iQOO 12','iQOO Neo 10','iQOO Neo 10R','iQOO Neo 9 Pro','iQOO Z10','iQOO Z9'],
      Poco:['F7','F6','F5','X7 Pro','X7','X6 Pro','X6','C85x 5G']
    }
  },
  Laptops: {
    label:'Laptop', art:'cat-laptop', storageLabel:'Storage', storage:['128 GB','256 GB','512 GB','1 TB','2 TB'], typed:'e.g. Inspiron 15, i5 11th gen, 16 GB RAM',
    brands:{Apple:['MacBook Air M4','MacBook Air M3','MacBook Air M2','MacBook Air M1','MacBook Pro 14 (M4)','MacBook Pro 14 (M3)','MacBook Pro 14 (M2)','MacBook Pro 14 (M1)','MacBook Pro 13 (M2)','MacBook Pro 13 (M1)'],Dell:[],HP:[],Lenovo:[],Asus:[],Acer:[],MSI:[],Samsung:[]}
  },
  Tablets: {
    label:'Tablet', art:'cat-tablet', storageLabel:'Storage', storage:['64 GB','128 GB','256 GB','512 GB','1 TB'], typed:'e.g. Galaxy Tab S9 FE',
    brands:{Apple:['iPad Pro (M4)','iPad Pro (M2)','iPad Pro (M1)','iPad Air (M3)','iPad Air (M2)','iPad Air (5th gen)','iPad (A16)','iPad (10th gen)','iPad (9th gen)','iPad mini (A17 Pro)','iPad mini (6th gen)'],Samsung:[],Xiaomi:[],OnePlus:[],Lenovo:[]}
  },
  Consoles: {
    label:'Gaming console', art:'cat-game', storageLabel:'Storage', storage:['Under 500 GB','500 GB','825 GB','1 TB','2 TB'], typed:'e.g. PlayStation 5 Slim',
    brands:{Sony:['PlayStation 5 Pro','PlayStation 5 Slim (Disc)','PlayStation 5 Slim (Digital)','PlayStation 5 (Disc)','PlayStation 5 (Digital)','PlayStation 4 Pro','PlayStation 4 Slim','PlayStation 4'],Microsoft:['Xbox Series X','Xbox Series S','Xbox One X','Xbox One S','Xbox One'],Nintendo:['Switch 2','Switch OLED','Switch','Switch Lite']}
  },
  Accessories: {
    label:'Watch, audio or gadget', art:'cat-accessory', storage:[], typed:'e.g. Watch Series 9 45 mm, AirPods Pro 2',
    brands:{Apple:[],Samsung:[],Sony:[],JBL:[],Garmin:[],OnePlus:[]}
  }
};

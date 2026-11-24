import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { HttpClient, HttpHeaders } from '@angular/common/http'; // <-- Import ini
import { Observable } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';


@Injectable({
  providedIn: 'root'
})
export class TempatserviceService {

  private baseUrl = 'https://selesai.my.id/emutowif/api/';

  public tempatList: any[] = [];
  private tempatListCache: Record<'haji' | 'umrah', any[]> = {
    haji: [],
    umrah: []
  };
  private initializedByType: Record<'haji' | 'umrah', boolean> = {
    haji: false,
    umrah: false
  };

  constructor(private storage: Storage, private http: HttpClient) {
    this.initStorage();
  }

  async initData(ibadahType: 'haji' | 'umrah' = 'haji', forceRefresh: boolean = false) {
    if (this.initializedByType[ibadahType] && !forceRefresh) {
      this.tempatList = this.tempatListCache[ibadahType];
      return this.tempatList;
    }

    try {
      const res: any = await firstValueFrom(
        this.http.get<any>(`${this.baseUrl}listlocations.php?ibadah_type=${ibadahType}`)
      );

      // Ambil array dari res.data
      const list = res?.data || [];
      this.tempatListCache[ibadahType] = list;
      this.tempatList = list;

      if (ibadahType === 'haji') {
        // Gabungkan dengan status di local storage jika ada
        await this.loadStatusFromStorage();
        this.tempatListCache[ibadahType] = this.tempatList;
      }

      this.initializedByType[ibadahType] = true;
      return this.tempatList;
    } catch (error) {
      console.error(`Gagal fetch data tempat (${ibadahType}):`, error);
      return [];
    }
  }

  loginAPI(usernameEmail: string, password: string): Observable<any> {
    // Karena API PHP kita nangkepnya pake $_POST biasa, kita kirim dalam format FormData
    const body = new FormData();
    body.append('username_email', usernameEmail);
    body.append('password', password);

    // Kirim request POST ke cPanel
    return this.http.post(`${this.baseUrl}/login.php`, body);
  }

  async initStorage() {
    await this.storage.create();
  }

  // tempatList = [
  //   {
  //     id: 0,
  //     nama: 'Makkah Awal',
  //     keterangan: 'Persiapan Ihram dan Umrah',
  //     url: 'https://pkbtalk24.com/wp-content/uploads/2025/04/msuim-haji-2025-Saudi-mulai-batasi-jamaah-umrah-masuk-mekah.jpg',
  //     lat: 21.3891,
  //     lon: 39.8579,
  //     rute1: { lat: 21.3901, lon: 39.8585 },
  //     rute2: { lat: 21.3880, lon: 39.8570 },
  //     rute3: { lat: 21.3875, lon: 39.8590 },
  //     rute4: { lat: 21.3895, lon: 39.8565 },
  //     open: 8,
  //     list: [
  //       {
  //         id: 0,
  //         nama: 'Tawaf Qudum',
  //         keterangan: 'penghormatan ketika pertama kali tiba di Masjidil Haram',
  //         url: 'https://awsimages.detik.net.id/visual/2023/07/01/jemaah-haji-melaksanakan-tawaf-ifadah-di-dekat-kabah-masjidil-haram-makkah-arab-saudi-sabtu-172023-1.jpeg?w=650&q=80',
  //         lat: 21.3891,
  //         lon: 39.8579,
  //         rute1: { lat: 21.3901, lon: 39.8585 },
  //         rute2: { lat: 21.3880, lon: 39.8570 },
  //         rute3: { lat: 21.3875, lon: 39.8590 },
  //         rute4: { lat: 21.3895, lon: 39.8565 },
  //         status: true,
  //       },
  //       {
  //         id: 1,
  //         nama: 'Tawaf Sai',
  //         keterangan: 'berjalan atau berlari-lari kecil antara bukit Shafa dan Marwah sebanyak tujuh kali.',
  //         url: 'https://nabawimulia.co.id/wp-content/uploads/2023/05/ibadah-Sai.jpg',
  //         lat: 21.3891,
  //         lon: 39.8579,
  //         rute1: { lat: 21.3901, lon: 39.8585 },
  //         rute2: { lat: 21.3880, lon: 39.8570 },
  //         rute3: { lat: 21.3875, lon: 39.8590 },
  //         rute4: { lat: 21.3895, lon: 39.8565 },
  //         status: false,
  //       },
  //     ]
  //   },
  //   {
  //     id: 1,
  //     nama: 'Arafah',
  //     keterangan: 'Wukuf di Padang Arafah',
  //     detail: "perisapan wukuf,  Melaksanakan salat Żuhur dan Aşar jama'-qaşar taqdim, melakukan wukuf sampai magrib",
  //     url: 'https://cdn0-production-images-kly.akamaized.net/yhNo-3lll2XxY264wcc00ojr4XI=/800x450/smart/filters:quality(75):strip_icc():format(webp)/kly-media-production/medias/3420246/original/026155800_1617619011-jabal-arafat_21730-5765.jpg',
  //     lat: 21.3542,
  //     lon: 39.9836,
  //     rute1: { lat: 21.3550, lon: 39.9840 },
  //     rute2: { lat: 21.3535, lon: 39.9820 },
  //     rute3: { lat: 21.3548, lon: 39.9830 },
  //     rute4: { lat: 21.3530, lon: 39.9845 },
  //     status: false,
  //     open: 9,
  //   },
  //   {
  //     id: 2,
  //     nama: 'Muzdalifah',
  //     keterangan: 'Menginap dan Mengumpulkan Batu',
  //     detail: "mengingap semalam, Melaksanakan salat isyak salat qaşar taqdim, sampai subuh terus salat subuh habis itu kemina",
  //     url: 'https://upload.wikimedia.org/wikipedia/commons/b/bf/Mabit_in_Muzdalifah.JPG',
  //     lat: 21.3628,
  //     lon: 39.9406,
  //     rute1: { lat: 21.3630, lon: 39.9410 },
  //     rute2: { lat: 21.3620, lon: 39.9400 },
  //     rute3: { lat: 21.3615, lon: 39.9412 },
  //     rute4: { lat: 21.3635, lon: 39.9398 },
  //     status: false,
  //     open: 10,
  //   },
  //   {
  //     id: 3,
  //     nama: 'Mina',
  //     keterangan: 'Melempar Jumrah dan Mabit',
  //     url: 'https://umrahbandung.id/wp-content/uploads/2023/08/melempar-jumrah-di-mina.jpg',
  //     lat: 21.4231,
  //     lon: 39.8943,
  //     rute1: { lat: 21.4240, lon: 39.8950 },
  //     rute2: { lat: 21.4225, lon: 39.8935 },
  //     rute3: { lat: 21.4235, lon: 39.8948 },
  //     rute4: { lat: 21.4218, lon: 39.8930 },
  //     status: false,
  //     open: [11, 12, 13],
  //     list: [
  //       {
  //         id: 0,
  //         nama: 'Jumrah Ula',
  //         keterangan: 'Lemparan Pertama',
  //         url: 'https://nuansantb.id/wp-content/uploads/2024/06/IMG-20240616-WA0171_copy_640x419.jpg',
  //         lat: -7.313849726080349,
  //         lon: 112.66829622873807,
  //         date: [12, 13],
  //       },
  //       {
  //         id: 1,
  //         nama: 'Jumrah Wustha',
  //         keterangan: 'Lemparan Kedua',
  //         url: 'https://cdn.kemenag.go.id/storage/posts/16_9/big/1718613830.jpg',
  //         lat: -7.313033034177666,
  //         lon: 112.66845158543634,
  //         date: [12, 13],
  //       },
  //       {
  //         id: 2,
  //         nama: 'Jumrah Aqabah',
  //         keterangan: 'Lemparan Terakhir',
  //         url: 'https://muhammadiyah.or.id/wp-content/uploads/2024/06/lempar-jumrah.jpg',
  //         lat: -7.3134298233520605,
  //         lon: 112.66855256728748,
  //         date: [11, 12, 13],
  //       },
  //     ]
  //   },
  //   {
  //     id: 4,
  //     nama: 'Makkah Akhir',
  //     keterangan: 'Tawaf Ifadah dan Sai',
  //     url: 'https://uici.ac.id/wp-content/uploads/2023/04/png_20230410_170228_0000.png.webp',
  //     lat: 21.3891,
  //     lon: 39.8579,
  //     open: 14,
  //     list: [
  //       //KOORDINAT MAKKAH BUAT DI CEK
  //       {
  //         id: 0,
  //         nama: 'Tawaf Ifadah',
  //         keterangan: 'mengelilingi Kabah sebanyak tujuh kali dengan posisi Kabah di sebelah kiri',
  //         url: 'https://awsimages.detik.net.id/visual/2023/07/01/jemaah-haji-melaksanakan-tawaf-ifadah-di-dekat-kabah-masjidil-haram-makkah-arab-saudi-sabtu-172023-1.jpeg?w=650&q=80',
  //         lat: 21.3891,
  //         lon: 39.8579,
  //         //KOORDINAT YANG INI
  //         rute1: { lat: -7.313824162433201, lon: 112.66798119462554 }, //RUTE 1
  //         rute2: { lat: -7.313888249245295, lon: 112.66847877285261 }, //RUTE 2
  //         rute3: { lat: -7.312983842217551, lon: 112.66863039962753 }, //RUTE 3
  //         rute4: { lat: -7.312884033964248, lon: 112.66816946407612 }, //RUTE 4
  //         status: true,
  //       },
  //       {
  //         id: 1,
  //         nama: 'Sai',
  //         keterangan: 'berjalan atau berlari-lari kecil bolak-balik tujuh kali antara bukit Shafa dan Marwah.',
  //         url: 'https://nabawimulia.co.id/wp-content/uploads/2023/05/ibadah-Sai.jpg',
  //         lat: 21.3542,
  //         lon: 39.9836,
  //         rute1: { lat: 21.3550, lon: 39.9840 },
  //         rute2: { lat: 21.3535, lon: 39.9820 },
  //         rute3: { lat: 21.3548, lon: 39.9830 },
  //         rute4: { lat: 21.3530, lon: 39.9845 },
  //         status: false,
  //       },
  //       {
  //         id: 2,
  //         nama: 'Tawaf Wada',
  //         keterangan: 'tawaf perpisahan yang dilakukan oleh jemaah haji setelah menyelesaikan semua rangkaian ibadah haji sebelum meninggalkan Makkah.',
  //         url: 'https://awsimages.detik.net.id/community/media/visual/2019/08/16/592b547f-a2c8-4488-af65-d05a8e398e20_169.jpeg?w=1200',
  //         lat: 21.3628,
  //         lon: 39.9406,
  //         rute1: { lat: 21.3630, lon: 39.9410 },
  //         rute2: { lat: 21.3620, lon: 39.9400 },
  //         rute3: { lat: 21.3615, lon: 39.9412 },
  //         rute4: { lat: 21.3635, lon: 39.9398 },
  //         status: false,
  //       },
  //     ]
  //   }
  // ];



  minaList = [
    {
      id: 0,
      nama: 'Jumrah Aqabah',
      keterangan: 'Lemparan Terakhir',
      url: 'https://muhammadiyah.or.id/wp-content/uploads/2024/06/lempar-jumrah.jpg',
      //KOORDINAT MINA 1
      lat: -7.313849726080349,
      lon: 112.66829622873807,
      rute1: { lat: 21.3630, lon: 39.9410 },
      rute2: { lat: 21.3620, lon: 39.9400 },
      rute3: { lat: 21.3615, lon: 39.9412 },
      rute4: { lat: 21.3635, lon: 39.9398 },
      status: false,
      date: [11, 12, 13],
    },
    {
      id: 1,
      nama: 'Jumrah Ula',
      keterangan: 'Lemparan Pertama',
      url: 'https://nuansantb.id/wp-content/uploads/2024/06/IMG-20240616-WA0171_copy_640x419.jpg',
      //KOORDINAT MINA 2
      lat: -7.313033034177666,
      lon: 112.66845158543634,
      rute1: { lat: 21.3901, lon: 39.8585 },
      rute2: { lat: 21.3880, lon: 39.8570 },
      rute3: { lat: 21.3875, lon: 39.8590 },
      rute4: { lat: 21.3895, lon: 39.8565 },
      status: true,
      date: [12, 13],
    },
    {
      id: 2,
      nama: 'Jumrah Wustha',
      keterangan: 'Lemparan Kedua',
      url: 'https://cdn.kemenag.go.id/storage/posts/16_9/big/1718613830.jpg',
      //KOORDINAT MINA 1
      lat: -7.3134298233520605,
      lon: 112.66855256728748,
      rute1: { lat: 21.3550, lon: 39.9840 },
      rute2: { lat: 21.3535, lon: 39.9820 },
      rute3: { lat: 21.3548, lon: 39.9830 },
      rute4: { lat: 21.3530, lon: 39.9845 },
      status: false,
      date: [12, 13],
    },

  ];

  makkahAwalList = [
    {
      id: 0,
      nama: 'Tawaf Qudum',
      keterangan: 'penghormatan ketika pertama kali tiba di Masjidil Haram',
      url: 'https://awsimages.detik.net.id/visual/2023/07/01/jemaah-haji-melaksanakan-tawaf-ifadah-di-dekat-kabah-masjidil-haram-makkah-arab-saudi-sabtu-172023-1.jpeg?w=650&q=80',
      lat: 21.3891,
      lon: 39.8579,
      rute1: { lat: 21.3901, lon: 39.8585 },
      rute2: { lat: 21.3880, lon: 39.8570 },
      rute3: { lat: 21.3875, lon: 39.8590 },
      rute4: { lat: 21.3895, lon: 39.8565 },
      status: true,
    },
    {
      id: 1,
      nama: 'Tawaf Sai',
      keterangan: 'berjalan atau berlari-lari kecil antara bukit Shafa dan Marwah sebanyak tujuh kali.',
      url: 'https://awsimages.detik.net.id/visual/2023/07/01/jemaah-haji-melaksanakan-tawaf-ifadah-di-dekat-kabah-masjidil-haram-makkah-arab-saudi-sabtu-172023-1.jpeg?w=650&q=80',
      lat: 21.3891,
      lon: 39.8579,
      rute1: { lat: 21.3901, lon: 39.8585 },
      rute2: { lat: 21.3880, lon: 39.8570 },
      rute3: { lat: 21.3875, lon: 39.8590 },
      rute4: { lat: 21.3895, lon: 39.8565 },
      status: true,
    },
  ]

  makkahList = [
    {
      id: 0,
      nama: 'Tawaf Ifadah',
      keterangan: 'mengelilingi Kabah sebanyak tujuh kali dengan posisi Kabah di sebelah kiri',
      url: 'https://awsimages.detik.net.id/visual/2023/07/01/jemaah-haji-melaksanakan-tawaf-ifadah-di-dekat-kabah-masjidil-haram-makkah-arab-saudi-sabtu-172023-1.jpeg?w=650&q=80',
      lat: 21.3891,
      lon: 39.8579,
      rute1: { lat: 21.3901, lon: 39.8585 },
      rute2: { lat: 21.3880, lon: 39.8570 },
      rute3: { lat: 21.3875, lon: 39.8590 },
      rute4: { lat: 21.3895, lon: 39.8565 },
      status: true,
    },
    {
      id: 1,
      nama: 'Sai',
      keterangan: 'berjalan atau berlari-lari kecil bolak-balik tujuh kali antara bukit Shafa dan Marwah.',
      url: 'https://nabawimulia.co.id/wp-content/uploads/2023/05/ibadah-Sai.jpg',
      lat: 21.3542,
      lon: 39.9836,
      rute1: { lat: 21.3550, lon: 39.9840 },
      rute2: { lat: 21.3535, lon: 39.9820 },
      rute3: { lat: 21.3548, lon: 39.9830 },
      rute4: { lat: 21.3530, lon: 39.9845 },
      status: false,
    },
    {
      id: 2,
      nama: 'Tawaf Wada',
      keterangan: 'tawaf perpisahan yang dilakukan oleh jemaah haji setelah menyelesaikan semua rangkaian ibadah haji sebelum meninggalkan Makkah.',
      url: 'https://awsimages.detik.net.id/community/media/visual/2019/08/16/592b547f-a2c8-4488-af65-d05a8e398e20_169.jpeg?w=1200',
      lat: 21.3628,
      lon: 39.9406,
      rute1: { lat: 21.3630, lon: 39.9410 },
      rute2: { lat: 21.3620, lon: 39.9400 },
      rute3: { lat: 21.3615, lon: 39.9412 },
      rute4: { lat: 21.3635, lon: 39.9398 },
      status: false,
    },
  ];

  getTempatById(id: number) {
    return this.tempatList.find(t => t.id === id);
  }

  getTempat() {
    return this.tempatList;
  }

  getMina() {
    return this.minaList;
  }
  getMinaById(id: number) {
    return this.minaList.find(t => t.id === id);
  }

  getMakkah() {
    return this.makkahList;
  }
  getMakkahById(id: number) {
    return this.makkahList.find(t => t.id === id);
  }


  async loadStatusFromStorage() {
    const storedStatus = await this.storage.get('status_tempat');
    if (storedStatus) {
      this.tempatList = this.tempatList.map(tempat => {
        const match = storedStatus.find((s: any) => s.id === tempat.id);
        return match ? { ...tempat, status: match.status } : tempat;
      });
    }
  }

  // Simpan status sekarang ke storage
  async saveStatusToStorage() {
    const statusData = this.tempatList.map(({ id, status }) => ({ id, status }));
    await this.storage.set('status_tempat', statusData);
  }

  async updateStatusTempat(id: number, statusBaru: boolean) {
    const tempat = this.tempatList[id];

    if (tempat) {
      tempat.status = statusBaru;
      await this.saveStatusToStorage();

      const cek = await this.storage.get('status_tempat');
      console.log('Status terkini di storage:', cek);

    }
  }

  async resetAllStatus() {
    this.tempatList.forEach(t => t.status = false);
    await this.saveStatusToStorage();
    this.updateStatusTempat(0, true);
  }

  //buat status nya mina
  async loadMinaStatusFromStorage() {
    const storedStatus = await this.storage.get('status_mina');
    if (storedStatus) {
      this.minaList = this.minaList.map(tempat => {
        const match = storedStatus.find((s: any) => s.id === tempat.id);
        return match ? { ...tempat, status: match.status } : tempat;
      });
    }
  }

  async saveMinaStatusToStorage() {
    const statusData = this.minaList.map(({ id, status }) => ({ id, status }));
    await this.storage.set('status_mina', statusData);
  }

  async updateMinaStatusTempat(id: number, statusBaru: boolean) {
    const tempat = this.minaList[id];

    if (tempat) {
      tempat.status = statusBaru;
      await this.saveMinaStatusToStorage();

      const cek = await this.storage.get('status_mina');
      console.log('Status terkini di storage:', cek);

    }
  }

  async resetAllMinaStatus() {
    this.minaList.forEach(t => t.status = false);
    await this.saveMinaStatusToStorage();
    this.updateMinaStatusTempat(0, true);
  }


  //buat status nya makkah
  async loadMakkahStatusFromStorage() {
    const storedStatus = await this.storage.get('status_Makkah');
    if (storedStatus) {
      this.makkahList = this.makkahList.map(tempat => {
        const match = storedStatus.find((s: any) => s.id === tempat.id);
        return match ? { ...tempat, status: match.status } : tempat;
      });
    }
  }

  async saveMakkahStatusToStorage() {
    const statusData = this.makkahList.map(({ id, status }) => ({ id, status }));
    await this.storage.set('status_Makkah', statusData);
  }

  async updateMakkahStatusTempat(id: number, statusBaru: boolean) {
    const tempat = this.makkahList[id];

    if (tempat) {
      tempat.status = statusBaru;
      await this.saveMakkahStatusToStorage();

      const cek = await this.storage.get('status_Makkah');
      console.log('Status terkini di storage:', cek);

    }
  }

  async resetAllMakkahStatus() {
    this.makkahList.forEach(t => t.status = false);
    await this.saveMakkahStatusToStorage();
    this.updateMakkahStatusTempat(0, true);
  }





  //baruuuu
  async saveTempatStatusToStorage(tempatList: any[]): Promise<void> {
    const statusData: { index1: number; index2: number; status: boolean }[] = [];

    tempatList.forEach((tempat: any, index1: number) => {
      if (tempat.list && Array.isArray(tempat.list)) {
        tempat.list.forEach((item: any, index2: number) => {
          statusData.push({
            index1,
            index2,
            status: item.status || false,
          });
        });
      }
    });

    await this.storage.set('status_tempatList', statusData);
  }


  async loadTempatStatusFromStorage(tempatList: any[]) {
    const storedStatus = await this.storage.get('status_tempatList');
    if (storedStatus) {
      storedStatus.forEach((saved: any) => {
        const { index1, index2, status } = saved;
        if (tempatList[index1]?.list?.[index2]) {
          tempatList[index1].list[index2].status = status;
        }
      });
    }
  }

  async updateTempatStatus(index1: number, index2: number, newStatus: boolean, tempatList: any[]) {
    if (tempatList[index1]?.list?.[index2]) {
      tempatList[index1].list[index2].status = newStatus;
      await this.saveTempatStatusToStorage(tempatList);
    }
  }
  async resetAllTempatStatus(tempatList: any[]): Promise<void> {
    // Set semua status di semua sub-tempat jadi false
    tempatList.forEach((tempat: any) => {
      if (tempat.list && Array.isArray(tempat.list)) {
        tempat.list.forEach((item: any) => {
          item.status = false;
        });
      }
    });

    // Simpan ke storage
    await this.saveTempatStatusToStorage(tempatList);

    // (Opsional) Aktifkan tempat pertama sebagai default
    if (tempatList[0]?.list?.[0]) {
      tempatList[0].list[0].status = true;
      await this.saveTempatStatusToStorage(tempatList);
    }
    if (tempatList[4]?.list?.[0]) {
      tempatList[4].list[0].status = true;
      await this.saveTempatStatusToStorage(tempatList);
    }

    // (Opsional) Debugging log
    const cek = await this.storage.get('status_tempatList');
    console.log('Status setelah reset:', cek);
  }


  //BARUUUUUUUUUUUUUUUUU
  private baseUrl1 = 'https://selesai.my.id/emutowif/api/users/';
  private cachedLocations: any[] = [];

  // Ambil data lokasi (cek cache memori dulu biar instan)
  async getLocationsFast(userId: number, forceRefresh: boolean = false): Promise<any[]> {
    if (this.cachedLocations.length > 0 && !forceRefresh) {
      return this.cachedLocations;
    }

    try {
      const res: any = await firstValueFrom(
        this.http.get<any>(`${this.baseUrl1}get_locations.php?user_id=${userId}`)
      );
      if (res?.status === 'success') {
        this.cachedLocations = res.data;
      }
    } catch (error) {
      console.error('Gagal fetch lokasi:', error);
    }

    return this.cachedLocations;
  }

  // Update riwayat ke server sekaligus update cache lokal
  updateUserActivity(userId: number, activityId: number, status: string): Observable<any> {
    const body = new FormData();
    body.append('user_id', userId.toString());
    body.append('activity_id', activityId.toString());
    body.append('status', status);

    return this.http.post<any>(`${this.baseUrl1}update_activity.php`, body);
  }

  completeUserActivity(userId: number, activityId: number, status: string = 'selesai', lat?: number, lon?: number): Observable<any> {
    // Kosongkan cache lokasi agar progres ter-refresh saat kembali ke halaman utama
    this.cachedLocations = [];

    const body = new FormData();
    body.append('user_id', userId.toString());
    body.append('activity_id', activityId.toString());
    body.append('status', status);
    if (lat !== undefined && lon !== undefined) {
      body.append('lat', lat.toString());
      body.append('lon', lon.toString());
    }

    // Gunakan baseUrl1 yang mengarah ke folder /api/users/
    return this.http.post<any>(`${this.baseUrl1}complete_activity.php`, body);
  }

  getUserActivityStatus(userId: number, activityId: number): Observable<{ status: string; activity_status: 'belum' | 'proses' | 'selesai'; completed_at?: string | null }> {
    return this.http.get<{ status: string; activity_status: 'belum' | 'proses' | 'selesai'; completed_at?: string | null }>(
      `${this.baseUrl1}get_activity_status.php?user_id=${userId}&activity_id=${activityId}`
    );
  }

  resetUserActivities(userId: number): Observable<any> {
    const body = new FormData();
    body.append('user_id', userId.toString());

    return this.http.post<any>(`${this.baseUrl1}reset_user_activities.php`, body);
  }

  getLeaderLocation(userId: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl1}get_leader_location.php?user_id=${userId}`);
  }


}

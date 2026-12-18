'use strict';

function buildExtraGroups() {
  return [
    {
      id: 'grp_pbnu',
      name: 'PBNU (2026-2031)',
      session: 'sabtu_pagi',
      office_address: 'Jl. Kramat Raya No. 164 Jakarta-10430',
      office_pic: '',
    },
    {
      id: 'grp_yarsis',
      name: 'YARSIS',
      session: 'sabtu_pagi',
      office_address: '',
      office_pic: '',
    },
    {
      id: 'grp_siti_hajar',
      name: 'RSI SITI HAJAR SIDOARJO',
      session: 'sabtu_pagi',
      office_address: '',
      office_pic: '',
    },
    {
      id: 'grp_yayasan_demak',
      name: "YAYASAN HASYIM ASY'ARI DEMAK",
      session: 'sabtu_pagi',
      office_address: '',
      office_pic: '',
    },
    {
      id: 'grp_keluarga',
      name: 'KELUARGA',
      session: 'minggu_siang',
      office_address: '',
      office_pic: '',
    },
  ];
}

function makeGuest(id, name, groupId, subgroup, jabatan, originNote) {
  return {
    id: id,
    name: name,
    group_id: groupId,
    subgroup: subgroup,
    jabatan: jabatan || '',
    kota: '',
    origin_note: originNote || null,
    status: 'BELUM_KONFIRMASI',
    delivery_method: 'BELUM_DIATUR',
    delivery_status: 'BELUM_DIKIRIM',
  };
}

function buildExtraGuests() {
  var guests = [];
  var pbnuNote = 'SK PBNU Masa Khidmah 2026-2031';
  var yarsisNote = 'Data Pengurus YARSIS & Pimpinan Unit';
  var shNote = 'Data RSI Siti Hajar Sidoarjo';

  // 1. PBNU — MUSTASYAR (33)
  var pbnuMustasyar = [
    'KH. Ahmad Mustofa Bisri',
    "Prof. Dr. KH. Ma'ruf Amin",
    'H. M. Jusuf Kalla',
    'KH. M. Anwar Manshur',
    'TGK. KH. Nuruzzahri Yahya',
    'AGH. Dr. Baharuddin HS, MA.',
    'TGH. LM Turmudzi Badaruddin',
    'KH. Taufiqurrahman Subki',
    'Prof. Dr. KH. Said Aqil Siroj, MA.',
    'Nyai Hj. Shinta Nuriyah A. Wahid',
    'Nyai Hj. Machfudhoh Aly Ubaid',
    'dr. KH. Umar Wahid',
    'KH. Abd. Matin Djawahir',
    'KH. Fuad Nurhasan',
    'KH. Muhtadi Dimyathi',
    'KH. Ulin Nuha Arwani',
    'Dr. KH. Irfan Yusuf',
    'KH. Idris Hamid',
    'KH. Abdul Ghofur',
    'KH. Wildan Salman',
    'KH. Jirjis Ali Maksum',
    "KH. As'ad Said Ali",
    'KH. Ali Akbar Marbun',
    'Prof. Dr. KH. Artani Hasbi',
    'AGH Habib Abdurrahim Assegaf',
    'KH. Muhammad Nuh Ad-Dawami',
    'KH. Abdullah Ubab Maimoen',
    'KH. Zakky Mubarok',
    'KH. Mustafa Bakri Nasution',
    'Dr. Muhammad A.S Hikam, MA., APU.',
    'Prof. Dr. KH. Masykuri Abdillah',
    'Prof. Dr. Moh. Mahfud MD',
    'Nyai Hj. Hizbiyah Rochim, M.A.',
  ];
  pbnuMustasyar.forEach(function (name, idx) {
    var num = String(idx + 1).padStart(2, '0');
    guests.push(makeGuest('pbnu_mus_' + num, name, 'grp_pbnu', 'Mustasyar PBNU', 'Mustasyar', pbnuNote));
  });

  // 2. PBNU — SYURIYAH (69)
  var pbnuSyuriyah = [
    ['Rais Aam', 'KH. Miftachul Akhyar'],
    ['Wakil Rais Aam', 'KH. Nurul Huda Jazuli'],
    ['Wakil Rais Aam', 'KH. Anwar Iskandar'],
    ['Wakil Rais Aam', 'KH. Afifuddin Muhajir'],
    ['Wakil Rais Aam', 'KH. Muhammad Musthofa Aqiel Sirodj'],
    ['Wakil Rais Aam', 'KH. Bahauddin Nur Salim'],
    ['Rais', 'KH. Aniq Muhammadun'],
    ['Rais', 'Prof. Dr. KH. Nasaruddin Umar, MA.'],
    ['Rais', 'KH. Ubaidillah Faqih'],
    ['Rais', 'KH. Mudatsir Badruddin'],
    ['Rais', 'KH. Ahmad Sadid Jauhari'],
    ['Rais', 'Prof. Dr. KH. Abun Bunyamin, M.A.'],
    ['Rais', 'KH. Abdullah Kafabihi Mahrus'],
    ['Rais', 'Prof. Dr. KH. Machasin'],
    ['Rais', 'Dr. KH. Abdul Ghafur Maimoen, MA.'],
    ['Rais', 'Prof. Dr. KH. Zainal Abidin'],
    ['Rais', 'KH. Muhammad Cholil Nafis, Lc., MA., Ph.D.'],
    ['Rais', 'Dr. (H.C.) KH. Zulfa Mustofa'],
    ['Rais', 'KH. Mahfudz Asirun'],
    ['Rais', 'KH. Ahmad Azaim Ibrohimy, Ph.D.'],
    ['Rais', 'KH. Sholahudin Al-Aiyub, M.Si.'],
    ['Rais', 'KH. Abdul Moqsith Ghazali, MA.'],
    ['Rais', 'Prof. Dr. KH. Ali Maschan Moesa'],
    ['Rais', 'KH. Ubaidillah Ruhiyat'],
    ['Rais', 'KH. Imam Buchori Cholil'],
    ['Rais', 'KH. Thontowi Djauhari Musaddad, Lc., MA'],
    ['Rais', 'KH. Ahmad Tajul Mafakhir'],
    ['Rais', 'KH. Sayyid Muhammad Hilal Al Aidid'],
    ['Rais', "Prof. Dr. HM. Asrorun Ni'am Sholeh, MA."],
    ['Rais', 'KH. Abdul Wahid Zamas'],
    ['Rais', 'KH. Abdurrahman Al-Kautsar'],
    ['Rais', 'Dr. KH. M. Afifudin Dimyathi, Lc., MA.'],
    ['Rais', 'Habib Ibrahim Luthfi bin Ahmad Al-Attas'],
    ['Rais', 'Dr. KH. Ahmad Fahrurrozi'],
    ['Rais', 'KH. Imam Jazuli, Lc., M.A.'],
    ['Rais', 'Prof. H. Nadirsyah Hosen, Ph.D.'],
    ['Rais', 'KH. Moch. Chozien Adenan'],
    ['Katib Aam', 'Prof. Dr. Ir. KH. Mohammad Nuh, DEA.'],
    ['Katib', 'KH. Sarmidi Husna, M.A.'],
    ['Katib', 'Prof. Dr. H. Kamaruddin Amin'],
    ['Katib', 'KH. Taj Yasin Maimoen'],
    ['Katib', 'KH. Hilmy Muhammad, MA.'],
    ['Katib', 'KH. Subhan Makmun'],
    ['Katib', 'Dr. KH. Reza Ahmad Zahid, Lc., MA.'],
    ['Katib', 'KH. Hasan Nuri Hidayatullah'],
    ['Katib', 'Dr. H. Ikhsan Abdullah, SH., MH.'],
    ['Katib', 'KH. Abdurrozaq Sholeh'],
    ['Katib', 'Dr. KH. Abdullah Syamsul Arifin'],
    ['Katib', 'KH. Kholid Dawam Anwar, Lc., MA.'],
    ['Katib', 'Dr. KH. Muhammad Adnan, Lc., MA.'],
    ['Katib', 'KH. Zuhrul Anam Hisyam'],
    ['Katib', 'KH. Jejen Zarnuji'],
    ['Katib', 'KH. Fahim Royani'],
    ['Katib', 'KH. Abdul Latif Malik, Lc.'],
    ['Katib', 'KH. Ahmad Sudrajat, Lc., MA.'],
    ['Katib', "KH. Moh. Abdullah Rif'an Nashir, Lc., M.Pd.I."],
    ['Katib', 'Dr. H. Ismail Cawidu, M.Si.'],
    ['Katib', 'Prof. Dr. H. Idrus Alhamid, S.Ag., M.Si.'],
    ['Katib', 'Dr. KH. Mujib Qulyubi, S.Ag., M.H.'],
    ['Katib', 'KH. M. Syarif Chumas Asy-Syawali'],
    ['Katib', "KH. Mas Achmad Sa'dullah Abdul Alim"],
    ['Katib', "KH. Mujiburrohman Ma'mun"],
    ['Katib', "KH. Mahbub Ma'afi Ramdlan, M.Hum."],
    ['Katib', 'Dr. H. Mohsen Alaydrus, M.M.'],
    ['Katib', 'KH. Salman Fuad Zain'],
    ['Katib', 'KH. Muhammad Yusron Sidqi, Lc., M.Ag.'],
    ['Katib', 'KH. Atok Romli Mustofha, M.S.i.'],
    ['Katib', 'Dr. Ahmad Ubaidy Hasbillah, S.Th.I, M.A.'],
    ['Katib', 'K. Khairuddin Habzis, M.HI.'],
  ];
  pbnuSyuriyah.forEach(function (item, idx) {
    var num = String(idx + 1).padStart(2, '0');
    guests.push(makeGuest('pbnu_syr_' + num, item[1], 'grp_pbnu', 'Syuriyah PBNU', item[0], pbnuNote));
  });

  // 3. PBNU — A'WAN (34)
  var pbnuAwan = [
    'Prof. Dr. TGH. Masnun Tahir',
    'Ny. Dra. Hj. Khofifah Indar Parawansa, MA.',
    'Habib Ahmad Edrus Al Habsyi',
    'KH. Fatahillah, S.Pd.I',
    'KH. Yusuf Chudori',
    "Dr. KH. Mu'tashim Billah, M.Pd.I.",
    'KH. Abdussalam Shohib',
    'Dr. KH. Nur Taufiq Sanusi, MA.',
    'Dra. Hj. Badriyah Fayumi, Lc., MA.',
    'Nyai Hj. Ida Fatimah Zainal',
    'H. Nusron Wahid, S.S., M.Si.',
    "KH. Ahmad Ma'sum Abror, M.Pd.I.",
    'H. Masduki Baidlowi',
    'H. Misbahul Ulum, SE.',
    'KH. Abdul Muhaimin',
    'H. Herman Deru',
    'H. Agustiar Sabran, S.Ikom.',
    'KH. Hambali Ilyas',
    'Dr. H. Ahmad Roziqi',
    'H. Sahbirin Noor',
    'H. Hilmi Ali Yafie',
    'KH. Masyhur Syihab',
    'Dr. KH. Muhajirin Yanis',
    'Prof. Dr. Ir. Eduart Wolok, ST., M.T.',
    'Prof. Dr. Suharnomo, S.E., M.Si.',
    'Prof. Dr. H. Muhammad Madyan, S.E., M.Si., M. Fin.',
    'Dr. H. Endin A.J. Soefihara',
    'Dr. Ir. KH. M. Musyaffak Fauzi, SH., M.Si.',
    'H. Nasyirul Falah Amru',
    'H. Andi Sahibuddin',
    'H. Robikin Emhas',
    'Prof. Dr. H. Sumper Mulia Harahap, M.Ag.',
    'Prof. Dr. Asasriwarni, SH., M.H.',
    'H. Adib Fuad, SH.',
  ];
  pbnuAwan.forEach(function (name, idx) {
    var num = String(idx + 1).padStart(2, '0');
    guests.push(makeGuest('pbnu_awn_' + num, name, 'grp_pbnu', "A'wan PBNU", "A'wan", pbnuNote));
  });

  // 4. PBNU — TANFIDZIYAH (74)
  var pbnuTanfidziyah = [
    ['Ketua Umum', 'KH. Kikin A. Hakim'],
    ['Wakil Ketua Umum', 'Drs. H. Saifullah Yusuf'],
    ['Wakil Ketua Umum', 'KH. Muhammad Faiz Syukron'],
    ['Wakil Ketua Umum', 'Prof. H. Ganefri, Ph.D.'],
    ['Wakil Ketua Umum', 'Dr. Ir. H. Muhammad Lukman Edy'],
    ['Wakil Ketua Umum', 'KH. Abdul Ghoffar Rozin'],
    ['Wakil Ketua Umum', 'Dr. H. Juri Ardiantoro'],
    ['Wakil Ketua Umum', "H. Irfan Asy'ari Sudirman Wahid, S.Sn., M.M."],
    ['Ketua', 'KH. Hasib Wahab Chasbullah'],
    ['Ketua', "KH. Ma'shum Faqih"],
    ['Ketua', 'Prof. Dr. KH. Moh. Mukri, M.Ag.'],
    ['Ketua', 'Prof. Dr. H. Nizar Ali, M.Ag.'],
    ['Ketua', 'H. Umarsyah, S.IP.'],
    ['Ketua', 'KH. Miftah Maulana Habiburrahman'],
    ['Ketua', 'H. Ahmad Rafiuddin'],
    ['Ketua', 'Dr. H. Puji Raharjo'],
    ['Ketua', 'Prof. Dr. KH. Noor Achmad'],
    ['Ketua', 'Dr. H. Imron Rosyadi Hamid, SE., M.Si.'],
    ['Ketua', "Dr. KH. Syamsul Ma'arif, M.A."],
    ['Ketua', 'Prof. Dr. H. Zaidi Abdad, M.Ag.'],
    ['Ketua', 'Dr. H. Eman Suryaman, SE., MM.'],
    ['Ketua', 'H. Abdullah Azwar Anas, M.Si.'],
    ['Ketua', 'Dr. dr. H. Chamim, Sp.OG.'],
    ['Ketua', 'Prof. H. Kacung Marijan, Ph.D.'],
    ['Ketua', 'Dr. H. Basnang Said, M.Ag.'],
    ['Ketua', 'KH. Lukman Harits Dimyathi'],
    ['Ketua', 'H. Iskandar Zulkarnaen, S.E., M.Si., Ph.D'],
    ['Ketua', 'Dr. KH. Khoirul Huda Basyir, Lc., S.Ag., M.S.i'],
    ['Ketua', 'H. Teguh Dartanto, Ph.D'],
    ['Ketua', 'Drs. Gufroni Sakaril, M.M.'],
    ['Ketua', 'Dr.rer.pol. H.M. Faishal Aminuddin'],
    ['Ketua', 'KH. M. Syarbani Haira, M.Si.'],
    ['Ketua', 'H. Moch Choirur Rofiq'],
    ['Ketua', 'H. A. Saifullah Naji'],
    ['Sekretaris Jenderal', 'H. Gudfan Arif, S.IP.'],
    ['Wakil Sekretaris Jenderal', 'H. Nur Hidayat'],
    ['Wakil Sekretaris Jenderal', 'H. M. Silahuddin, MH.'],
    ['Wakil Sekretaris Jenderal', 'H. S. Suleman Tanjung, M.Pd.'],
    ['Wakil Sekretaris Jenderal', 'H. A. Syarif Munawi, ME., M.Sc.'],
    ['Wakil Sekretaris Jenderal', 'Drs. H. Lukman Khakim, M.Si.'],
    ['Wakil Sekretaris Jenderal', 'KH. Muhyidin Thohir, M.Pd.I.'],
    ['Wakil Sekretaris Jenderal', 'H. Lukman Umafagur, S.Hut., M.Si.'],
    ['Wakil Sekretaris Jenderal', 'Hari Usmayadi, M.Kom.'],
    ['Wakil Sekretaris Jenderal', 'H. Saiful Munir, S.H., M.Kn.'],
    ['Wakil Sekretaris Jenderal', 'H. Abdul Malik Haramain, M.Si.'],
    ['Wakil Sekretaris Jenderal', 'Dr. KH. Muhammad Shalahuddin A. Warits'],
    ['Wakil Sekretaris Jenderal', 'H. Faisal Saimima, S.E.'],
    ['Wakil Sekretaris Jenderal', 'Muhammad Khoironi, S.H., M.H.'],
    ['Wakil Sekretaris Jenderal', 'Dr. Itkonul Hakim'],
    ['Wakil Sekretaris Jenderal', 'Dr. KH. Muhammad Nur Hayid'],
    ['Wakil Sekretaris Jenderal', 'H. Fathurrohman Taufiq, S.Sos.I, M.I.Kom.'],
    ['Wakil Sekretaris Jenderal', 'Dr. KH. Najiburrahman Wahid, M.A.'],
    ['Wakil Sekretaris Jenderal', 'Wahyudi Djafar, SH.'],
    ['Wakil Sekretaris Jenderal', 'H. M. Ali Yusuf, M.I.kom.'],
    ['Wakil Sekretaris Jenderal', 'KH. Zaimul Umam Nur Salim'],
    ['Wakil Sekretaris Jenderal', "H. Aminuddin Ma'ruf"],
    ['Wakil Sekretaris Jenderal', 'Dr. Ahmad Ali Fahmi, S.H., M.H.'],
    ['Wakil Sekretaris Jenderal', 'H. Idy Muzayyad, S.HI., M.Si.'],
    ['Wakil Sekretaris Jenderal', 'Drs. H. Abdullah Latopada, MA.'],
    ['Wakil Sekretaris Jenderal', 'Dr. Bahrul Fuad, M.A.'],
    ['Wakil Sekretaris Jenderal', 'H. M. Ghozi Alfatih'],
    ['Wakil Sekretaris Jenderal', 'H. Mohamad Sofwan'],
    ['Wakil Sekretaris Jenderal', 'H. Abdur Rohim Hasan'],
    ['Wakil Sekretaris Jenderal', 'H. Iwan Alamsyah, S.E.'],
    ['Wakil Sekretaris Jenderal', 'H. Aditya Wardana'],
    ['Wakil Sekretaris Jenderal', 'H. Moh. Arwani Thomafi'],
    ['Bendahara Umum', "Prof. Dr. H. Ainun Na'im"],
    ['Bendahara', 'Dr. H. Agus Rofiudin'],
    ['Bendahara', 'Kawendra Lukistian'],
    ['Bendahara', 'dr. H. Dimas Wibowo'],
    ['Bendahara', 'Dr. H. Faisal Ali Hasyim,SE.'],
    ['Bendahara', 'Dr. H. Rahmat Hidayat'],
    ['Bendahara', 'Aris Ariyanto, S.T.'],
    ['Bendahara', 'TGH. Ibnu Halil, S.Ag., M.Pd.I.'],
  ];
  pbnuTanfidziyah.forEach(function (item, idx) {
    var num = String(idx + 1).padStart(2, '0');
    guests.push(makeGuest('pbnu_tan_' + num, item[1], 'grp_pbnu', 'Tanfidziyah PBNU', item[0], pbnuNote));
  });

  // 5. YARSIS (29)
  var yarsisRows = [
    ['Pengurus YARSIS', 'Ketua Umum', 'Prof. Dr. Ir. Mohammad NUH, DEA'],
    ['Pengurus YARSIS', 'Ketua I', "Dr. dr. M. Zulfikar As'ad, MMR"],
    ['Pengurus YARSIS', 'Ketua II', 'Prof. Dr. Muchlas Samani, M.Pd'],
    ['Pengurus YARSIS', 'Ketua III', 'Prof. Dr. Mohammad Nasih, SE., Mt., Ak'],
    ['Pengurus YARSIS', 'Ketua IV', "Dr. Moh. Ma'ruf, SH., MH"],
    ['Pengurus YARSIS', 'Sekretaris Umum', 'dr. Mabruri'],
    ['Pengurus YARSIS', 'Sekretaris', 'Dr. Mohammad Ghozi, ST., MT'],
    ['Pengurus YARSIS', 'Bendahara Umum', 'Achmad Jani, SE., SH., MM., MH'],
    ['Pengurus YARSIS', 'Bendahara', 'Dr. Umi Anugerah Izzati, M.Psi., Psikolog'],
    ['Pengurus YARSIS', 'Pembantu Umum', 'Ir. Mohammad Djaelani'],
    ['Pengurus YARSIS', 'Pembantu Umum', 'Drs. Ec. Abdul Halim'],
    ['Pengurus YARSIS', 'Pembantu Umum', 'Muzakki Yamani, S.Pd.I'],
    ['Pengurus YARSIS', 'Pembantu Umum', 'Rachma Rizqina Mardhotillah, ST., MT'],
    ['Pengurus YARSIS', 'Pembantu Umum', 'dr. Eldien Muhammad Shidqy, Sp.U., M.Ked.Klin'],
    ['Pimpinan Unit — RSIS A. Yani', 'Direktur', 'dr. Hendro Soelistijono, MM., M.Kes'],
    ['Pimpinan Unit — RSIS A. Yani', 'Wakil Direktur Medis dan Keperawatan', 'drg. Laily Rachmawati, Sp.Perio'],
    ['Pimpinan Unit — RSIS A. Yani', 'Wakil Direktur Umum dan Keuangan', 'Moch. Amsa Effendi Pohan, SE'],
    ['Pimpinan Unit — RSIS A. Yani', 'Wakil Direktur P3SI', 'dr. Widayanti'],
    ['Pimpinan Unit — RSIS Jemursari', 'Direktur', 'dr. Bangun T. Purwaka, Sp.OG., Subsp KFm., M.Kes'],
    ['Pimpinan Unit — RSIS Jemursari', 'Wakil Direktur Medis dan Keperawatan', 'dr. Kinanti Setyastuti, M.Kes'],
    ['Pimpinan Unit — RSIS Jemursari', 'Wakil Direktur Umum dan Keuangan', 'Drs. Danu Djoko Rusmanto, Ak'],
    ['Pimpinan Unit — RSIS Jemursari', 'Wakil Direktur P3SI', 'Dr. dr. Danny Irawan, Sp.PD., FINASIM'],
    ['Pimpinan Unit — UNUSA', 'Rektor', 'Prof. Dr. Ir. Tri Yogi Yuwono, DEA., IPU., ASEAN.Eng'],
    ['Pimpinan Unit — UNUSA', 'Wakil Rektor I', 'Prof. Dr. Eng. Ir. Ahmad Rusdiansyah, M.Eng'],
    ['Pimpinan Unit — UNUSA', 'Wakil Rektor II', 'Prof. Dr. Drs. Mohamad Yusak Anshori, MM'],
    ['Pimpinan Unit — UNUSA', 'Wakil Rektor III', 'Prof. Dr. Bambang Sektiari Lukiswanto, DEA., DVM'],
    ['Pimpinan Unit — RSI NAP', 'Direktur', 'dr. Abdul Rokhim, MARS., FISQua'],
    ['Pimpinan Unit — RSI NAP', 'Wakil Direktur Medis dan Keperawatan', 'dr. Siti Ashfiyah'],
    ['Pimpinan Unit — RSI NAP', 'Wakil Direktur Umum dan Keuangan', 'drg. Achmad Zayadi'],
  ];
  yarsisRows.forEach(function (item, idx) {
    var num = String(idx + 1).padStart(2, '0');
    guests.push(makeGuest('yarsis_' + num, item[2], 'grp_yarsis', item[0], item[1], yarsisNote));
  });

  // 6. RSI SITI HAJAR SIDOARJO (35)
  var sitiHajarRows = [
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'H. Isa Hasannudin., S.HI'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'Hj. Nur Lutfiyah., M.M.Pd'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'Ir. Hj. Nur Ilmiyah Wahyuni'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'R. Rizki Ansanta., S.Sos., M.M'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'Hj. Mufidah Anggraeni,BA'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'Elok Sifak Munadiroh., S.Ag., M.Pd'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'Mohammad Fahmi., SIP'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'dr Atik, Sp. D'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'dr Reny, Sp. D'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'dr Sutrisno, Sp, An'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'dr Dwiraras, Sp. P'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'dr Hernowo, Sp. B'],
    ['Pengurus BPM RSI Siti Hajar Sidoarjo', 'Pengurus BPM RSI Siti Hajar Sidoarjo', 'dr Surya'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'dr Erly Mawar N A'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'dr. Afan Abdul Jabbar'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Ning Ana Sumari'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Tri Restu Juwita A, S. Kep., Ns'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Suti Aminah'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'dr. Dyah Ayu Masita'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Arsyda Noor Laksmi, SKM'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'dr Iqbal Faizin, M.Kes, AIFO-K.'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Kiky Aunillah Yolanda, SKM.'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Mohammad Fahmi., SIP'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'R. Rizki Ansanta., S.Sos., M.M'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Ir. Hj. Nur Ilmiyah Wahyuni'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Hj. Mufidah Anggraeni'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Hj. Nur Lutfiyah., M.M.Pd'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Elok Sifak Munadiroh., S.Ag., M.Pd'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'H. Isa Hasannudin., S.HI'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Sinta Rahmawati, S. A.'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Rokhmad Yossi Muliawan'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'A. Hasan Fahmi'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Sifi Akhiruliyah'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'dr. Muji Retnaning Rini Sp. A., M. Kes'],
    ['RSI Siti Hajar Sidoarjo', 'Di RSI Siti Hajar Sidoarjo', 'Dr. dr. Hj. Andiani., M.Kes., Sp.KKLP., FISPH., FISCM., CHt., CEFHLM.'],
  ];
  sitiHajarRows.forEach(function (item, idx) {
    var num = String(idx + 1).padStart(2, '0');
    guests.push(makeGuest('sh_' + num, item[2], 'grp_siti_hajar', item[0], item[1], shNote));
  });

  // 7. YAYASAN HASYIM ASY'ARI DEMAK & RSI NU DEMAK (14)
  var demakNote = "Data Yayasan Hasyim Asy'ari Demak & RSI NU Demak";
  var demakRows = [
    ["YAYASAN HASYIM ASY'ARI DEMAK", "KH. M. Zainal Arifin Ma’shum"],
    ["YAYASAN HASYIM ASY'ARI DEMAK", "KH. M. Alawy Mas’udi"],
    ["YAYASAN HASYIM ASY'ARI DEMAK", 'Drs. H. Saronji Dahlan, M.H.'],
    ["YAYASAN HASYIM ASY'ARI DEMAK", 'KH. Muhamad Aminuddin'],
    ["YAYASAN HASYIM ASY'ARI DEMAK", "Drs. H. Sa’dullah, M.Ag."],
    ["YAYASAN HASYIM ASY'ARI DEMAK", 'H. Nur Arifin, S.T.'],
    ["YAYASAN HASYIM ASY'ARI DEMAK", 'Dra. Hj. Safira Machrusah, M.A.A.S.'],
    ["YAYASAN HASYIM ASY'ARI DEMAK", 'Dr. KH. Fahmy Akbar Idries, S.E., M.M.'],
    ['RSI NU DEMAK', 'dr. H. Abdul Aziz, M.H.Kes., M.K.M. (ARS)'],
    ['RSI NU DEMAK', 'dr. Hj. Anik Martani'],
    ['RSI NU DEMAK', 'Maryanto, S.Kep., Ners.'],
    ['RSI NU DEMAK', "H. apt. Akhmad Safi'i, M.A.R.S."],
    ['RSI NU DEMAK', "Sa’adati, S.E."],
    ['RSI NU DEMAK', 'Maksumatul Faidloh, S.E.'],
  ];
  demakRows.forEach(function (item, idx) {
    var num = String(idx + 1).padStart(2, '0');
    var g = makeGuest('ydemak_' + num, item[1], 'grp_yayasan_demak', item[0], '', demakNote);
    g.kota = 'Demak';
    guests.push(g);
  });

  // 8. KELUARGA — MINGGU SIANG (46)
  var kelNote = 'Data Keluarga (Minggu Siang)';
  var kelRows = [
    ["Kek, H. Syafi'i", 'Munib sekalian', ''],
    ["Kek, H. Syafi'i", 'Ashfiyyah', ''],
    ["Kek, H. Syafi'i", 'Alfiyyah', ''],
    ["Kek, H. Syafi'i", 'Afwah', ''],
    ["Kek, H. Syafi'i", "Marfu'ah", ''],
    ["Kek, H. Syafi'i", 'Nadliroh', ''],
    ['Keluarga KH. Abdus Syakur', "KH. Anas Ma'ruf (sekalian)", ''],
    ['Keluarga KH. Abdus Syakur', 'KH. M. Sholeh Syakur (sekalian)', ''],
    ['Keluarga KH. Abdus Syakur', 'Hj. Istiqomah', ''],
    ['Keluarga KH. Abdus Syakur', 'Hj. Fauziyah', ''],
    ['Keluarga Hj. Maryam', 'Muhammad Nur (sekalian)', ''],
    ['Keluarga Hj. Maryam', "Musta'in (sekalian)", ''],
    ["Keluarga Nyai Masri'ah", 'Hj. Zainiyah', ''],
    ["Keluarga Nyai Masri'ah", 'H. Khoirul Anwar (sekalian)', ''],
    ["Keluarga Nyai Masri'ah", "Muhammad Syafi'i (sekalian)", ''],
    ["Keluarga Nyai Masri'ah", 'Bahrul Ulum (sekalian)', ''],
    ["Keluarga Nyai Masri'ah", 'H. Arif Anwar (sekalian)', ''],
    ["Keluarga Nyai Masri'ah", 'Muhammad Roqib (sekalian)', ''],
    ['Keluarga KH. Sarbini', 'Nur Diana (sekalian)', ''],
    ['PP. Salafiyah', 'Nyai Hj. Chilyah Choiron', 'Bangil Pasuruan'],
    ['Brangkal', 'Bapak H. Sirojur Munir (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Ibu Titik Zainun Nasikhah (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Bapak Agus Lukman Hakim (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Ibu Indiyati Qomariah (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Bapak Mankin (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Bapak Djazuli Mahbob (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Bapak Rochmat (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Ibu Hj. Alfiyah', 'Brangkal'],
    ['Brangkal', 'Ibu Mariyam (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Ibu Lina', 'Brangkal'],
    ['Brangkal', 'Ibu Riska (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Ibu Hj. Fatimah', 'Brangkal'],
    ['Brangkal', 'Bapak H. Lukman (Sekalian)', 'Brangkal'],
    ['Brangkal', 'Bapak H. Nasik', 'Brangkal'],
    ['Malang', 'Bapak Najib (Sekalian)', 'Malang'],
    ['Malang', 'Ibu Hj. Zulfa (Istrinya KH. Mad)', 'Malang'],
    ['Semelo', 'Ibu Hj. Sholikhah', 'Semelo'],
    ['Keboan', 'Ibu Hj. Fatimatul Fahimah (Sekalian)', 'Keboan'],
    ['Keboan', 'Bapak Sholihuddin (Sekalian)', 'Keboan'],
    ['Keboan', 'Bapak H. Nasir (Sekalian)', 'Keboan'],
    ['Keboan', 'Ibu Hj. Siti Mahmudah', 'Keboan'],
    ['Mojoagung', 'Bapak Muhayat (Sekalian)', 'Mojoagung'],
    ['Mojoagung', 'Bapak Rudi (Sekalian)', 'Mojoagung'],
    ['Brangkal', 'Bapak Bustanul Arifin', 'Brangkal'],
    ['Brangkal', 'Bapak Imam Fathur Rozi', 'Brangkal'],
    ['Brangkal', 'Bapak Luthfi', 'Brangkal'],
  ];
  kelRows.forEach(function (item, idx) {
    var num = String(idx + 1).padStart(2, '0');
    var g = makeGuest('kel_' + num, item[1], 'grp_keluarga', item[0], '', kelNote);
    g.kota = item[2] || 'Bangil Pasuruan';
    guests.push(g);
  });

  return guests;
}

module.exports = {
  buildExtraGroups: buildExtraGroups,
  buildExtraGuests: buildExtraGuests,
};


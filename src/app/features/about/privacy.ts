import { Locale } from '../../core/i18n/i18n.service';

const en = {
  title: 'Your privacy',
  intro:
    'We keep what we need to rank cups, and nothing we could sell. This is our notice under Malaysia’s Personal Data Protection Act 2010.',
  sections: [
    {
      title: 'Without an account',
      lines: [
        'You can look around and log up to 30 cups. Those cups stay in your browser and never reach us, unless you sign in and they move to your account.',
      ],
    },
    {
      title: 'With an account',
      lines: [
        'We keep your name, handle and profile picture address, the cups you log with their notes and prices, your photos and recipes, the cafes you add, your answers about who serves what, and the problems you report.',
        'Auth0 handles signing in. It keeps your email address, or the name, email and picture of the Google account that you use. We never see your password, and we do not copy your email address into our own data. We keep a fingerprint of it instead: a code from which nobody can read the address, so that one address counts as one person. Nobody else sees any part of your address.',
      ],
    },
    {
      title: 'What others see',
      lines: [
        'Scores and usual prices from 3 or more people together, and how many people had a drink at a cafe or say that it is served there. The home page may show that someone had a drink at a cafe, with a drink that is not on our list as they typed it, but never who. Keep a cup private and it does not show there.',
        'A recipe that you share shows your name and picture. Your notes, your prices, your list and the photos of your cups are only for you.',
        'When you report something, moderators see what you wrote, not who you are. When most people behind a score are new, moderators see their names, when they joined and how many cups they logged, but not the scores they gave.',
      ],
    },
    {
      title: 'Where you are',
      lines: [
        'If you tap “Near me”, your browser asks you first. We use your position to answer that one question and do not keep it. Your position is only saved when you add a cafe and choose to use it as the position of the cafe.',
      ],
    },
    {
      title: 'On your device',
      lines: [
        'Your browser remembers your area, your last drink, light or dark, and any cups you logged without an account. While you are signed in, it also keeps your sign-in.',
      ],
    },
    {
      title: 'Who helps us run this',
      lines: [
        'Microsoft Azure stores the data. Auth0 handles signing in. Google Analytics counts visits and uses cookies for it. Google Fonts sends your browser the letters you are reading. These companies may handle data outside Malaysia.',
        'We do not sell data, show ads or take money for rankings.',
      ],
    },
    {
      title: 'How long we keep it',
      lines: [
        'As long as you have an account. Under Settings you can delete it at any time. Your profile, the fingerprint of your email address, your cups, notes, prices, photos, answers and recipes then go at once, and the scores are worked out again without you. You can choose to leave your live recipes for others, without your name.',
        'Our nightly backups are gone after 30 days. Cafes that you added stay, without saying that it was you. We keep only a random number, so that a backup never brings you back.',
        'Your sign-in at Auth0 stays until we remove it there. It holds none of your cups.',
      ],
    },
  ],
  rightsTitle: 'Your choices',
  rights:
    'You do not have to give us anything to use the site. You can see and correct your name, handle, cups and recipes yourself, or delete them all.',
  contact:
    'To ask for a copy of your data, to have your sign-in removed, or for anything else, write to',
  updated: 'Last changed on 26 December 2026.',
};

const ms: typeof en = {
  title: 'Privasi anda',
  intro:
    'Kami menyimpan apa yang perlu untuk menilai setiap cawan, dan tiada apa yang boleh dijual. Ini notis kami di bawah Akta Perlindungan Data Peribadi 2010.',
  sections: [
    {
      title: 'Tanpa akaun',
      lines: [
        'Anda boleh melihat-lihat dan mencatat hingga 30 cawan. Catatan itu kekal dalam pelayar anda dan tidak dihantar kepada kami, kecuali apabila anda log masuk dan catatan itu dipindahkan ke akaun anda.',
      ],
    },
    {
      title: 'Dengan akaun',
      lines: [
        'Kami menyimpan nama, nama pengguna dan alamat gambar profil anda, cawan yang anda catat bersama nota dan harganya, gambar dan resipi anda, kafe yang anda tambah, jawapan anda tentang siapa yang menyediakan minuman tertentu, serta masalah yang anda laporkan.',
        'Auth0 menguruskan log masuk. Auth0 menyimpan alamat e-mel anda, atau nama, e-mel dan gambar akaun Google yang anda gunakan. Kami tidak pernah melihat kata laluan anda, dan tidak menyalin alamat e-mel anda ke dalam data kami. Kami hanya menyimpan cap jarinya: satu kod yang tidak boleh dibaca semula sebagai alamat, supaya satu alamat dikira sebagai seorang. Orang lain tidak nampak alamat anda, walau sebahagian pun.',
      ],
    },
    {
      title: 'Apa yang orang lain nampak',
      lines: [
        'Skor dan harga biasa daripada 3 orang atau lebih secara bersama, serta bilangan orang yang pernah minum sesuatu di sebuah kafe atau berkata ia ada di situ. Halaman utama mungkin memaparkan bahawa seseorang minum sesuatu di sebuah kafe, dan minuman yang tiada dalam senarai kami seperti yang ditaip, tetapi bukan siapa orangnya. Catatan yang anda jadikan peribadi tidak dipaparkan di situ.',
        'Resipi yang anda kongsi memaparkan nama dan gambar anda. Nota, harga, senarai dan gambar cawan anda hanya untuk anda.',
        'Apabila anda melaporkan sesuatu, moderator nampak apa yang anda tulis, bukan siapa anda. Apabila kebanyakan orang di sebalik sesuatu skor masih baharu, moderator nampak nama mereka, bila mereka menyertai dan berapa cawan yang mereka catat, tetapi bukan skor yang mereka beri.',
      ],
    },
    {
      title: 'Lokasi anda',
      lines: [
        'Jika anda mengetik “Dekat saya”, pelayar anda akan bertanya dahulu. Kami menggunakan lokasi anda untuk menjawab soalan itu sahaja dan tidak menyimpannya. Lokasi hanya disimpan apabila anda menambah kafe dan memilih untuk menggunakannya sebagai lokasi kafe itu.',
      ],
    },
    {
      title: 'Pada peranti anda',
      lines: [
        'Pelayar anda mengingati kawasan anda, minuman terakhir anda, mod cerah atau gelap, dan cawan yang anda catat tanpa akaun. Selagi anda log masuk, pelayar turut menyimpan log masuk anda.',
      ],
    },
    {
      title: 'Siapa yang membantu kami',
      lines: [
        'Microsoft Azure menyimpan data. Auth0 menguruskan log masuk. Google Analytics mengira lawatan dan menggunakan kuki untuk tujuan itu. Google Fonts menghantar huruf yang anda baca ini kepada pelayar anda. Syarikat-syarikat ini mungkin mengendalikan data di luar Malaysia.',
        'Kami tidak menjual data, tidak memaparkan iklan dan tidak menerima bayaran untuk kedudukan.',
      ],
    },
    {
      title: 'Berapa lama kami menyimpannya',
      lines: [
        'Selagi anda mempunyai akaun. Anda boleh memadamnya pada bila-bila masa dalam Tetapan. Profil, cap jari alamat e-mel, catatan, nota, harga, gambar, jawapan dan resipi anda dipadam serta-merta, dan skor dikira semula tanpa anda. Anda boleh memilih untuk meninggalkan resipi yang sudah disiarkan untuk orang lain, tanpa nama anda.',
        'Salinan sandaran harian kami luput selepas 30 hari. Kafe yang anda tambah kekal, tanpa menyatakan bahawa anda yang menambahnya. Kami hanya menyimpan satu nombor rawak, supaya salinan sandaran tidak sekali-kali mengembalikan akaun anda.',
        'Rekod log masuk anda di Auth0 kekal sehingga kami memadamnya di sana. Rekod itu tidak mengandungi catatan anda.',
      ],
    },
  ],
  rightsTitle: 'Pilihan anda',
  rights:
    'Anda tidak perlu memberi kami apa-apa untuk menggunakan laman ini. Anda boleh melihat dan membetulkan nama, nama pengguna, catatan dan resipi anda sendiri, atau memadam semuanya.',
  contact:
    'Untuk meminta salinan data anda, memadam rekod log masuk anda, atau hal lain, tulis kepada',
  updated: 'Kali terakhir diubah pada 26 Disember 2026.',
};

export const privacy: Record<Locale, typeof en> = { en, ms };

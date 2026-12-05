import type { Metadata } from 'next';
import { ContactEmail } from '@/src/components/ContactEmail';
import { site } from '@/src/lib/site';

export const metadata: Metadata = { title: 'Support' };

export default function SupportPage() {
  return (
    <main className="page">
      <h1>Support</h1>
      <p>
        Need help with {site.appName}, found a bug, or want to report a user? Email <ContactEmail />. We usually reply
        within 24 hours.
      </p>

      <h2>Frequently asked questions</h2>

      <h3>How do I follow someone?</h3>
      <p>
        Open the People tab, search for their name or username and tap Follow. Their places appear on your map and in your
        feed once they approve your request, or right away if their account is public.
      </p>

      <h3>Who can see my places?</h3>
      <p>
        Only you and your followers. Unless you make your account public in Profile → Privacy, you approve each follower,
        and you can remove one at any time from their profile. Places you mark private are seen by no one else. If you
        share a city map, anyone with its link also sees the places in that city that aren’t private, until you stop
        sharing it.
      </p>

      <h3>How do I share a city map with someone who doesn’t use {site.appName}?</h3>
      <p>
        Open one of your city maps from your profile and tap the share button at the top. You get a link that opens the
        map as a web page, without the app. Private places are never on it. Tap the same button to stop sharing; the
        link stops working right away.
      </p>

      <h3>How do I report a place or block someone?</h3>
      <p>
        Open the place and tap the ••• button to report it or block the person who saved it. You can also block someone
        from their profile with the ••• button. Blocked users are listed under Profile → Blocked users, where you can
        unblock them.
      </p>

      <h3>How do I delete my account?</h3>
      <p>
        Go to Profile → Delete account and enter your password. Your account and all your places, photos and follows are
        deleted permanently. If you can’t open the app, email us from the address you signed up with and we will
        delete it for you.
      </p>

      <h3>Why does the app ask for my location?</h3>
      <p>
        To center the map on you, to save a place where you are standing and to show nearby places from people you follow. The
        app only uses your location while it is open. You can change this any time in the iPhone Settings app.
      </p>

      <section id="tr" lang="tr" className="lang-block">
        <h2>Destek (Türkçe)</h2>
        <p>
          Yardıma mı ihtiyacınız var, bir hata mı buldunuz ya da bir kullanıcıyı mı şikâyet etmek istiyorsunuz?{' '}
          <ContactEmail /> adresine yazın; genellikle 24 saat içinde yanıt veririz.
        </p>
        <ul>
          <li>
            <strong>Hesap silme:</strong> Profile → Delete account bölümünde şifrenizi girin. Hesabınız ve tüm yerleriniz,
            fotoğraflarınız ve takipleriniz kalıcı olarak silinir.
          </li>
          <li>
            <strong>Takip:</strong> Kişiler sekmesinde ad veya kullanıcı adıyla arayıp Takip et’e dokunun. İsteğiniz
            onaylandığında, hesap herkese açıksa hemen, o kişinin yerleri haritanızda ve akışınızda görünür. Yerlerinizi
            yalnızca takipçileriniz görür; hesabınız gizliyse her takipçiyi siz onaylarsınız.
          </li>
          <li>
            <strong>Harita paylaşma:</strong> Profilinizden bir şehir haritanızı açıp üstteki paylaş düğmesine dokunun.
            Haritayı uygulama olmadan açılan bir web sayfası olarak gösteren bir bağlantı oluşur; gizli yerler bu sayfada
            görünmez. Paylaşımı aynı düğmeden durdurabilirsiniz; bağlantı hemen çalışmayı bırakır.
          </li>
          <li>
            <strong>Şikâyet ve engelleme:</strong> Bir yerin sayfasındaki ••• düğmesiyle yeri şikâyet edebilir veya
            kaydeden kişiyi engelleyebilirsiniz. Engellediğiniz kişileri Profile → Blocked users bölümünde görebilir ve
            engeli kaldırabilirsiniz.
          </li>
          <li>
            <strong>Konum:</strong> Haritayı size göre ortalamak, bulunduğunuz yeri kaydetmek ve takip ettiğiniz kişilerin
            yakındaki yerlerini göstermek için yalnızca uygulama açıkken kullanılır.
          </li>
        </ul>
      </section>
    </main>
  );
}

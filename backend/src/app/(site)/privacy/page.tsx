import type { Metadata } from 'next';
import { ContactEmail } from '@/src/components/ContactEmail';
import { site } from '@/src/lib/site';

export const metadata: Metadata = { title: 'Privacy Policy' };

// Keep this page in sync with what the code actually does. App Review compares the two.
export default function PrivacyPage() {
  return (
    <main className="page">
      <h1>Privacy Policy</h1>
      <p className="updated">Last updated: {site.legalUpdatedAt}</p>
      <div className="lang-switch">
        <a href="#en">English</a>
        <a href="#tr">Türkçe</a>
      </div>

      <section id="en" lang="en" className="lang-block">
        <p>
          {site.appName} is a social map app developed and operated by {site.developer} (“we”, “us”). This policy explains
          what data the app collects, why, who can see it and how you can delete it. Contact: <ContactEmail />
        </p>

        <h2>Data we collect</h2>
        <h3>Account</h3>
        <p>
          Your email address, your password (we only store a one-way bcrypt hash, never the password itself), your
          username, and the first name, last name, bio and profile photo you choose to add.
        </p>
        <h3>Failed sign-ins</h3>
        <p>
          When a sign-in fails, the email address that was tried and the network (IP) address it came from, kept for one
          day to stop people from guessing passwords.
        </p>
        <h3>Places you save</h3>
        <p>
          The name, category, address, notes, favorite food and drink, the photos you attach, the coordinates of the
          place and the city it is in, which your phone works out from those coordinates. When you tap “I Went Again”,
          the day you went back; whoever can see the place sees how often and when last.
        </p>
        <h3>Follows and safety</h3>
        <p>
          Who you follow and who follows you, follow requests, whether your account is public, your favorites, the users
          you block and the reports you send.
        </p>
        <h3>Shared maps</h3>
        <p>
          For each city map you share as a link: the city, the link’s random address, the language of its page and when
          you shared it.
        </p>
        <h3>Location</h3>
        <p>
          With your permission, the app uses your device’s precise location while you are using it: to center the map,
          to store the coordinates of a place when you save it where you are, and to load the places of the people you
          follow in the area shown on the map. For that request the app sends only the center of the map area, rounded to about 1 km,
          and it is not stored. We don’t use your location in the background and we don’t keep a location history.
        </p>
        <h3>Technical data</h3>
        <p>
          Like any web service, our hosting provider records standard request logs (such as IP address, time and
          requested address) for security and debugging. Our server also logs errors and security events, such as a
          sign-in locked after too many wrong passwords, with email addresses masked. Both are kept for a short time.
        </p>

        <h2>How we use it</h2>
        <p>
          Only to provide the app’s features. We do not sell your data, we do not show ads, and we do not track you
          across other companies’ apps or websites.
        </p>

        <h2>Who can see your data</h2>
        <ul>
          <li>
            In the app, your places, notes and photos are shown only to you and your followers. Following is one-way: the people you
            follow don’t see your places unless they follow you too. Places you mark private are shown to no one else.
          </li>
          <li>
            Your account is private unless you make it public: then you approve each follower yourself. If you make it
            public, any signed-in user can follow you without asking. You can remove a follower at any time.
          </li>
          <li>
            Other signed-in users can find you by name, by username, or by your email address if they type all of it, so
            they can ask to follow you. Search results and your profile show your name, username, profile photo and bio,
            how many places you share, and how many followers and follows you have. Your email address is never shown to
            other users.
          </li>
          <li>
            Photos are stored under random, hard-to-guess links. In the app the photos of your places are shown only to
            you and your followers, and your profile photo wherever your name appears to other users. Anyone who is given
            the exact link of a photo can open it.
          </li>
          <li>
            If you share one of your city maps, anyone who has its link can open it as a web page, without the app and
            without signing in. It shows your name, your bio and the places in that city that aren’t private, with their
            category, district, location, notes, favorite food and drink, and photos. Messaging apps that show a preview
            of the link see your first name, the city and the map. The page is kept out of search engines, but people you
            send the link to can pass it on. You can stop sharing at any time from that city map in the app, and the link
            stops working right away.
          </li>
          <li>
            If you block someone, neither of you follows the other anymore and you no longer see each other in search.
          </li>
        </ul>

        <h2>AI summaries (OpenAI)</h2>
        <p>
          A place can show a short “What friends say” summary. It is created only when you tap <em>Summarize with AI</em>{' '}
          and agree to the explanation shown in the app. We then send the notes, descriptions and favorite food and drink
          that you and the people you follow saved for that place to OpenAI, which writes the summary. Names, email
          addresses and photos are not sent: entries are labeled “Friend 1”, “Friend 2” and so on. Your own shared
          entries can be part of a summary that one of your followers requests for the same place. Summaries are cached on our server and
          deleted when any account is deleted. OpenAI processes this data as our service provider under its API terms.
        </p>

        <h2>Service providers</h2>
        <ul>
          <li>Vercel Inc. — hosting of the server and storage of photos</li>
          <li>Neon — database hosting</li>
          <li>OpenAI — AI summaries, only when you request one</li>
        </ul>
        <p>
          Our server and database are hosted in the European Union (Frankfurt, Germany). Service providers may process
          some data in other countries, including the United States, with appropriate safeguards.
        </p>

        <h2>How long we keep data and how to delete it</h2>
        <p>
          We keep your data until you delete it. Deleting a place also deletes its photos, and removing your profile
          photo deletes it. You can delete your account at
          any time in the app under <strong>Profile → Delete account</strong>. This permanently deletes your account,
          places, photos, follows, favorites, shared maps, blocks and reports right away. Database backups kept by our provider for
          disaster recovery are overwritten within a few days. You can also ask us to delete your data by email.
        </p>

        <h2>Your rights</h2>
        <p>
          You can view and edit your data in the app, delete it, and contact us to request a copy, a correction or a
          deletion, or to object to processing. These rights apply under the Turkish Personal Data Protection Law (KVKK,
          No. 6698), the EU GDPR and similar laws. Write to <ContactEmail />.
        </p>

        <h2>Children</h2>
        <p>{site.appName} is not intended for children under 13, and we do not knowingly collect their data.</p>

        <h2>Security</h2>
        <p>
          All traffic is encrypted with HTTPS, passwords are hashed with bcrypt, the app keeps your sign-in in your
          phone’s secure storage (the iOS Keychain), and every request is checked so that you
          can only see your own places, the shared places of the people you follow and the city maps people shared as a
          link.
        </p>

        <h2>Changes</h2>
        <p>If this policy changes, we will update this page and the date at the top.</p>
      </section>

      <section id="tr" lang="tr" className="lang-block">
        <h2>Gizlilik Politikası (Türkçe)</h2>
        <p>
          {site.appName}, {site.developer} tarafından geliştirilen ve işletilen bir sosyal harita uygulamasıdır. Bu metin,
          uygulamanın hangi verileri neden topladığını, kimlerin görebildiğini ve verilerinizi nasıl silebileceğinizi
          açıklar. İletişim: <ContactEmail />
        </p>

        <h3>Topladığımız veriler</h3>
        <ul>
          <li>
            <strong>Hesap:</strong> e-posta adresiniz, şifreniz (şifrenin kendisini değil, yalnızca tek yönlü bcrypt
            özetini saklarız), kullanıcı adınız ve eklemeyi seçtiğiniz ad, soyad, biyografi ve profil fotoğrafı.
          </li>
          <li>
            <strong>Başarısız girişler:</strong> bir giriş denemesi başarısız olduğunda denenen e-posta adresi ve
            denemenin geldiği ağ (IP) adresi; şifre tahminini önlemek için bir gün saklanır.
          </li>
          <li>
            <strong>Kaydettiğiniz yerler:</strong> ad, kategori, adres, notlar, favori yemek ve içecek, eklediğiniz
            fotoğraflar, yerin koordinatları ve telefonunuzun bu koordinatlardan bulduğu şehir. “Yine gittim”e
            dokunduğunuzda yere yeniden gittiğiniz gün; yeri görebilen herkes kaç kez ve en son ne zaman gittiğinizi görür.
          </li>
          <li>
            <strong>Takip ve güvenlik:</strong> kimleri takip ettiğiniz ve kimlerin sizi takip ettiği, takip istekleri,
            hesabınızın herkese açık olup olmadığı, favorileriniz, engellediğiniz kullanıcılar ve gönderdiğiniz
            şikâyetler.
          </li>
          <li>
            <strong>Paylaşılan haritalar:</strong> bağlantıyla paylaştığınız her şehir haritası için şehir, bağlantının
            rastgele adresi, sayfanın dili ve paylaşım tarihi.
          </li>
          <li>
            <strong>Konum:</strong> İzin verirseniz uygulama, siz kullanırken cihazınızın hassas konumunu haritayı
            ortalamak, bulunduğunuz yerde kaydettiğiniz yerin koordinatlarını saklamak ve haritada görünen bölgedeki
            takip ettiğiniz kişilerin yerlerini yüklemek için kullanır. Bu istek için sunucuya yalnızca harita bölgesinin yaklaşık 1 km’ye
            yuvarlanmış merkezi gönderilir ve saklanmaz. Konumunuzu arka planda kullanmayız ve konum geçmişi tutmayız.
          </li>
          <li>
            <strong>Teknik veriler:</strong> Barındırma sağlayıcımız güvenlik ve hata ayıklama için standart istek
            kayıtları (IP adresi, zaman, istenen adres gibi) tutar. Sunucumuz da hataları ve çok fazla yanlış şifre
            nedeniyle kilitlenen girişler gibi güvenlik olaylarını, e-posta adreslerini maskeleyerek kaydeder. Bu
            kayıtların hepsi kısa süre saklanır.
          </li>
        </ul>

        <h3>Verileri nasıl kullanıyoruz</h3>
        <p>
          Yalnızca uygulamanın özelliklerini sunmak için. Verilerinizi satmayız, reklam göstermeyiz ve sizi başka
          şirketlerin uygulama ve sitelerinde takip etmeyiz.
        </p>

        <h3>Verilerinizi kimler görebilir</h3>
        <ul>
          <li>
            Uygulamada yerleriniz, notlarınız ve fotoğraflarınız yalnızca size ve takipçilerinize gösterilir. Takip tek yönlüdür:
            takip ettiğiniz kişiler, onlar da sizi takip etmedikçe yerlerinizi görmez. Gizli olarak işaretlediğiniz
            yerler başka kimseye gösterilmez.
          </li>
          <li>
            Hesabınızı herkese açık yapmadıkça hesabınız gizlidir ve her takipçiyi siz onaylarsınız. Herkese açık
            yaparsanız giriş yapmış her kullanıcı sizi sormadan takip edebilir. Bir takipçiyi istediğiniz zaman
            çıkarabilirsiniz.
          </li>
          <li>
            Giriş yapmış diğer kullanıcılar sizi takip etmek isteyebilmek için adınızla, kullanıcı adınızla ya da e-posta
            adresinizin tamamını yazarak bulabilir. Arama sonuçlarında ve profilinizde adınız, kullanıcı adınız, profil
            fotoğrafınız, biyografiniz, paylaştığınız yer sayısı ve takipçi ile takip sayılarınız görünür. E-posta adresiniz diğer
            kullanıcılara hiçbir zaman gösterilmez.
          </li>
          <li>
            Fotoğraflar rastgele, tahmin edilmesi zor bağlantılarla saklanır. Uygulamada yerlerinizin fotoğrafları
            yalnızca size ve takipçilerinize, profil fotoğrafınız ise adınızın diğer kullanıcılara göründüğü her yerde
            gösterilir. Bir fotoğrafın bağlantısının tam adresi kendisine verilen biri onu açabilir.
          </li>
          <li>
            Şehir haritalarınızdan birini paylaşırsanız, bağlantısına sahip olan herkes onu uygulama olmadan ve giriş
            yapmadan bir web sayfası olarak açabilir. Sayfada adınız, biyografiniz ve o şehirdeki gizli olmayan yerleriniz;
            kategorileri, ilçeleri, konumları, notları, favori yemek ve içecekleri ve fotoğraflarıyla görünür. Bağlantının
            önizlemesini gösteren mesajlaşma uygulamaları adınızı, şehri ve haritayı görür. Sayfa arama motorlarının dışında
            tutulur, ancak bağlantıyı gönderdiğiniz kişiler onu başkalarına iletebilir. Paylaşımı uygulamada o şehir
            haritasından istediğiniz zaman durdurabilirsiniz; bağlantı hemen çalışmayı bırakır.
          </li>
          <li>Birini engellerseniz artık birbirinizi takip etmezsiniz ve aramada birbirinizi görmezsiniz.</li>
        </ul>

        <h3>Yapay zekâ özetleri (OpenAI)</h3>
        <p>
          Bir yer için kısa bir “What friends say” özeti oluşturulabilir. Özet yalnızca siz <em>Summarize with AI</em>{' '}
          düğmesine dokunup uygulamada gösterilen açıklamayı onayladığınızda oluşturulur. Bu durumda sizin ve
          takip ettiğiniz kişilerin o yer için kaydettiği notlar, açıklamalar ve favori yemek ve içecekler özeti yazması
          için OpenAI’a gönderilir. Ad, e-posta ve fotoğraf gönderilmez; kayıtlar “Friend 1”, “Friend 2” gibi
          etiketlenir. Takipçilerinizden biri aynı yer için özet istediğinde paylaştığınız kayıtlar da özete dahil
          olabilir.
          Özetler sunucumuzda önbelleğe alınır ve herhangi bir hesap silindiğinde silinir. OpenAI bu verileri API
          koşulları kapsamında hizmet sağlayıcımız olarak işler.
        </p>

        <h3>Hizmet sağlayıcılar</h3>
        <p>
          Vercel Inc. (sunucunun barındırılması ve fotoğrafların saklanması), Neon (veritabanı) ve OpenAI (yalnızca özet
          istediğinizde). Sunucumuz ve veritabanımız Avrupa Birliği’nde (Frankfurt, Almanya) barındırılır. Hizmet
          sağlayıcılar bazı verileri ABD dahil başka ülkelerde, uygun güvencelerle işleyebilir.
        </p>

        <h3>Saklama süresi ve silme</h3>
        <p>
          Verilerinizi siz silene kadar saklarız. Bir yeri silmek fotoğraflarını da siler; profil fotoğrafınızı
          kaldırdığınızda o da silinir. Hesabınızı uygulamada istediğiniz
          zaman <strong>Profile → Delete account</strong> bölümünden silebilirsiniz. Bu işlem hesabınızı, yerlerinizi,
          fotoğraflarınızı, takiplerinizi, favorilerinizi, paylaşılan haritalarınızı, engellemelerinizi ve şikâyetlerinizi hemen ve kalıcı olarak
          siler. Sağlayıcımızın felaket kurtarma için tuttuğu veritabanı yedekleri birkaç gün içinde üzerine yazılır.
          Verilerinizin silinmesini e-postayla da isteyebilirsiniz.
        </p>

        <h3>Haklarınız</h3>
        <p>
          6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) ve benzeri mevzuat kapsamında verilerinize erişme,
          düzeltilmesini, silinmesini veya bir kopyasını isteme ve işlenmesine itiraz etme haklarına sahipsiniz.
          Başvurularınız için: <ContactEmail />
        </p>

        <h3>Çocuklar</h3>
        <p>{site.appName} 13 yaşından küçük çocuklara yönelik değildir ve bilerek onların verilerini toplamayız.</p>

        <h3>Güvenlik</h3>
        <p>
          Tüm trafik HTTPS ile şifrelenir, şifreler bcrypt ile özetlenir, uygulama oturumunuzu telefonunuzun güvenli
          deposunda (iOS Anahtar Zinciri) saklar ve her istekte yalnızca kendi yerlerinizi,
          takip ettiğiniz kişilerin paylaştığı yerleri ve bağlantıyla paylaşılmış şehir haritalarını görebildiğiniz kontrol
          edilir.
        </p>

        <h3>Değişiklikler</h3>
        <p>Bu politika değişirse bu sayfayı ve en üstteki tarihi güncelleriz. Son güncelleme: {site.legalUpdatedAtTr}.</p>
      </section>
    </main>
  );
}

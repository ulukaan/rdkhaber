import { describe, expect, it, vi } from "vitest";
import {
  decodeHtmlEntities,
  extractCaption,
  findFirstFeedThumbnail,
  findFullPostImage,
  findLatestShortcode,
  getLatestInstagramPost,
  parseOgMeta,
  pickImageUrl,
} from "@/lib/instagram";

const PROFILE_HTML = `
  <img src="https:\\/\\/scontent.cdninstagram.com\\/v\\/t51.2885-19\\/473830510_n.jpg?stp=dst-jpg_s150x150_tt6" />
  <a href="/p/DhnBF1RoIoS/">latest</a>
  <img src="https:\\/\\/scontent.cdninstagram.com\\/v\\/t51.82787-15\\/985232779_n.jpg?stp=dst-jpg_s640x640" />
`;

const POST_HTML = `
  <meta property="og:title" content="D&#xfc;zce Radikal on Instagram: &quot;D&#xfc;zce Belediyesi Zab&#x131;ta M&#xfc;d&#xfc;rl&#xfc;&#x11f;&#xfc;&quot;" />
  <meta property="og:description" content="0 likes, 0 comments - duzceradikal on December 31, 2026: &quot;D&#xfc;zce Belediyesi Zab&#x131;ta M&#xfc;d&#xfc;rl&#xfc;&#x11f;&#xfc; ekipleri denetim yapt&#x131;.&quot;." />
  <meta property="og:image" content="https://scontent.cdninstagram.com/v/t51.82787-15/985232779_n.jpg?stp=c220.0.663.662a_dst-jpg_e35_s640x640_tt6&amp;_nc_cat=106" />
  <script type="application/json">{"url":"https:\\/\\/scontent.cdninstagram.com\\/v\\/t51.82787-15\\/985232779_n.jpg?stp=dst-jpg_e35_tt6&amp;_nc_cat=106"}</script>
`;

describe("instagram parsing", () => {
  it("decodes Turkish numeric entities in captions", () => {
    expect(decodeHtmlEntities("Zab&#x131;ta M&#xfc;d&#xfc;rl&#xfc;&#x11f;&#xfc;")).toBe("Zabıta Müdürlüğü");
  });

  it("extracts the quoted Instagram caption", () => {
    expect(
      extractCaption(
        "0 likes, 0 comments - duzceradikal on December 31, 2026: &quot;D&#xfc;zce Belediyesi Zab&#x131;ta denetimi.&quot;.",
      ),
    ).toBe("Düzce Belediyesi Zabıta denetimi.");
  });

  it("reads the latest shortcode and skips the profile picture", () => {
    expect(findLatestShortcode(PROFILE_HTML)).toBe("DhnBF1RoIoS");
    expect(findFirstFeedThumbnail(PROFILE_HTML)).toContain("/t51.82787-15/");
    expect(findFirstFeedThumbnail(PROFILE_HTML)).not.toContain("/t51.2885-19/");
  });

  it("prefers the uncropped post image over the square og crop", () => {
    const og = parseOgMeta(POST_HTML);
    const imageUrl = pickImageUrl(PROFILE_HTML, og.image, POST_HTML);
    expect(og.description).toContain("Zabıta");
    expect(findFullPostImage(POST_HTML, og.image)).toContain("stp=dst-jpg_e35_tt6");
    expect(imageUrl).toContain("/t51.82787-15/985232779_n.jpg");
    expect(imageUrl).toContain("stp=dst-jpg_e35_tt6");
    expect(imageUrl).not.toContain("c220.0.663.662a");
  });

  it("builds the latest post from profile and og tags", async () => {
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/p/DhnBF1RoIoS/")) return new Response(POST_HTML);
      if (url.includes("/duzceradikal/")) return new Response(PROFILE_HTML);
      return new Response("", { status: 404 });
    });
    try {
      await expect(getLatestInstagramPost("https://www.instagram.com/duzceradikal")).resolves.toEqual({
        shortcode: "DhnBF1RoIoS",
        url: "https://www.instagram.com/p/DhnBF1RoIoS/",
        imageUrl: expect.stringContaining("stp=dst-jpg_e35_tt6"),
        caption: "Düzce Belediyesi Zabıta Müdürlüğü ekipleri denetim yaptı.",
        username: "duzceradikal",
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

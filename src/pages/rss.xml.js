import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import sanitizeHtml from "sanitize-html";
import MarkdownIt from "markdown-it";
import { SITE } from "../site-config";

export const prerender = true;

const parser = new MarkdownIt();

const withAbsoluteUrl = (attribute, baseUrl) => (tagName, attributes) => ({
  tagName,
  attribs: attributes[attribute]
    ? {
        ...attributes,
        [attribute]: new URL(attributes[attribute], baseUrl).href,
      }
    : attributes,
});

const renderContent = (post, site) => {
  const postUrl = new URL(`/blog/${post.id}/`, site);
  return sanitizeHtml(parser.render(post.body), {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
    transformTags: {
      a: withAbsoluteUrl("href", postUrl),
      img: withAbsoluteUrl("src", postUrl),
    },
  });
};

export async function GET(context) {
  const blog = (await getCollection("blog")).sort(
    (first, second) =>
      second.data.pubDate.getTime() - first.data.pubDate.getTime(),
  );
  return rss({
    title: `${SITE.author.fullName}'s Blog`,
    description: `Posts by ${SITE.author.fullName}`,
    site: context.site,
    items: blog.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      content: renderContent(post, context.site),
      link: `/blog/${post.id}/`,
    })),
  });
}

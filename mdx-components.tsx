import Image, { type ImageProps } from 'next/image'
import { type MDXComponents } from 'mdx/types'
import { CodeBlock } from './components/CodeBlock'

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    Image: ({ alt, ...props }: ImageProps) => <Image alt={alt} {...props} />,
    // ArticleLayout renders the page's only h1.
    h1: 'h2',
    a: ({ href, ...props }: React.ComponentPropsWithoutRef<'a'>) => (
      <a href={href} {...(href?.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })} {...props} />
    ),
    pre: CodeBlock,
  }
}

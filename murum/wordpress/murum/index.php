<?php get_header(); ?>
<?php if ( is_singular() ) : the_post(); ?>
<div class="boite ouverture"><h1 style="font-size:clamp(2rem,5vw,4rem)"><?php the_title(); ?></h1></div>
<div class="boite texte" style="box-sizing:content-box;padding-bottom:var(--vide)"><?php the_content(); ?></div>
<?php else : ?>
<div class="boite ouverture"><h1><?php echo is_search() ? 'Recherche' : esc_html( wp_strip_all_tags( get_the_archive_title() ) ); ?></h1></div>
<ul class="boite presse" style="padding-bottom:var(--vide)"><?php while ( have_posts() ) : the_post(); ?><li><time><?php echo esc_html( get_the_date() ); ?></time><span class="src"><?php echo esc_html( get_post_type_object( get_post_type() )->labels->singular_name ); ?></span><div class="quoi"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></div></li><?php endwhile; ?></ul>
<div class="boite"><?php the_posts_pagination(); ?></div>
<?php endif; ?>
<?php get_footer();

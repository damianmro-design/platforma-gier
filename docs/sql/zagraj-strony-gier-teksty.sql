-- Poprawki treści: czas Co Wy na to? w katalogu i pasujące artykuły na stronach gier. Baza: ggxfccvrswbnxfuavnht.
update public.zagraj_catalog_games
set published = published || jsonb_build_object('time', '20–75 min', 'minTime', 20,
      'description', 'Przewiduj najpopularniejsze odpowiedzi i sprawdź, czy naprawdę znasz swoją ekipę.'),
    draft = case when draft is null then null else draft || jsonb_build_object('time', '20–75 min', 'minTime', 20,
      'description', 'Przewiduj najpopularniejsze odpowiedzi i sprawdź, czy naprawdę znasz swoją ekipę.') end
where slug = 'co-ludzie-powiedza';

-- Artykuł o grach na telewizor nie pasuje do gier bez telewizora; walentynki we dwoje nie pasują do gry od 3 osób.
delete from public.zagraj_seo_article_games
where (article_slug = 'gry-na-telewizor-sterowane-telefonem' and game_slug in ('tylko-my', 'szyfr', 'va-banque'))
   or (article_slug = 'gry-na-walentynki-dla-dwojga' and game_slug = 'zakrecone-haslo');

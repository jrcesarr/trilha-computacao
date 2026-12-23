-- Uma consulta parecida, em outra loja: quantos livros
-- cada autor tem, do que tem mais para o que tem menos.
SELECT autores.nome, count(*) AS livros
FROM livros
JOIN autores ON autores.id = livros.autor_id
GROUP BY autores.nome
ORDER BY livros DESC, autores.nome;

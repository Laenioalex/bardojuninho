CREATE TABLE `cardapio_categorias` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(80) NOT NULL,
	`descricao` varchar(200),
	`ordem` int NOT NULL DEFAULT 0,
	`ativa` boolean NOT NULL DEFAULT true,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `cardapio_categorias_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cardapio_itens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoria_id` int NOT NULL,
	`nome` varchar(120) NOT NULL,
	`descricao` varchar(300),
	`preco_centavos` int,
	`foto_id` int,
	`destaque` boolean NOT NULL DEFAULT false,
	`disponivel` boolean NOT NULL DEFAULT true,
	`ordem` int NOT NULL DEFAULT 0,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `cardapio_itens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `galeria` (
	`id` int AUTO_INCREMENT NOT NULL,
	`imagem_id` int NOT NULL,
	`legenda` varchar(120),
	`ordem` int NOT NULL DEFAULT 0,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `galeria_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `cardapio_itens` ADD CONSTRAINT `cardapio_itens_categoria_id_cardapio_categorias_id_fk` FOREIGN KEY (`categoria_id`) REFERENCES `cardapio_categorias`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cardapio_itens` ADD CONSTRAINT `cardapio_itens_foto_id_imagens_id_fk` FOREIGN KEY (`foto_id`) REFERENCES `imagens`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `galeria` ADD CONSTRAINT `galeria_imagem_id_imagens_id_fk` FOREIGN KEY (`imagem_id`) REFERENCES `imagens`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `cardapio_itens_cat_idx` ON `cardapio_itens` (`categoria_id`);
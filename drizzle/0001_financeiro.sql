CREATE TABLE `lancamentos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`data` date NOT NULL,
	`tipo` enum('entrada','saida') NOT NULL,
	`categoria` varchar(40) NOT NULL,
	`descricao` varchar(200),
	`valor_centavos` int NOT NULL,
	`jogador_id` int,
	`partida_id` int,
	`criado_por` int,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `lancamentos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mensalidades` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jogador_id` int NOT NULL,
	`competencia` varchar(7) NOT NULL,
	`valor_centavos` int NOT NULL,
	`isento` boolean NOT NULL DEFAULT false,
	`pago_em` date,
	`lancamento_id` int,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `mensalidades_id` PRIMARY KEY(`id`),
	CONSTRAINT `mensalidades_jogador_mes_idx` UNIQUE(`jogador_id`,`competencia`)
);
--> statement-breakpoint
ALTER TABLE `lancamentos` ADD CONSTRAINT `lancamentos_jogador_id_jogadores_id_fk` FOREIGN KEY (`jogador_id`) REFERENCES `jogadores`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lancamentos` ADD CONSTRAINT `lancamentos_partida_id_partidas_id_fk` FOREIGN KEY (`partida_id`) REFERENCES `partidas`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `lancamentos` ADD CONSTRAINT `lancamentos_criado_por_admins_id_fk` FOREIGN KEY (`criado_por`) REFERENCES `admins`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mensalidades` ADD CONSTRAINT `mensalidades_jogador_id_jogadores_id_fk` FOREIGN KEY (`jogador_id`) REFERENCES `jogadores`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mensalidades` ADD CONSTRAINT `mensalidades_lancamento_id_lancamentos_id_fk` FOREIGN KEY (`lancamento_id`) REFERENCES `lancamentos`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `lancamentos_data_idx` ON `lancamentos` (`data`);
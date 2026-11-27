CREATE TABLE `admins` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(120) NOT NULL,
	`email` varchar(190) NOT NULL,
	`senha_hash` varchar(100) NOT NULL,
	`papel` enum('admin','editor') NOT NULL DEFAULT 'editor',
	`ativo` boolean NOT NULL DEFAULT true,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `admins_id` PRIMARY KEY(`id`),
	CONSTRAINT `admins_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `adversarios` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(120) NOT NULL,
	`escudo_id` int,
	`bairro` varchar(80),
	`cidade` varchar(80),
	`contato_nome` varchar(120),
	`contato_whatsapp` varchar(20),
	`local_id` int,
	`obs` text,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `adversarios_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `competicoes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(120) NOT NULL,
	`tipo` enum('amistoso','campeonato','copa','festival') NOT NULL DEFAULT 'amistoso',
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `competicoes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `configuracoes` (
	`chave` varchar(60) NOT NULL,
	`valor` text NOT NULL,
	CONSTRAINT `configuracoes_chave` PRIMARY KEY(`chave`)
);
--> statement-breakpoint
CREATE TABLE `eventos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`partida_id` int NOT NULL,
	`tipo` enum('gol','amarelo','vermelho') NOT NULL,
	`jogador_id` int,
	`assistente_id` int,
	`minuto` int,
	`penalti` boolean NOT NULL DEFAULT false,
	`gol_contra` boolean NOT NULL DEFAULT false,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `eventos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `imagens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mime` varchar(40) NOT NULL,
	`dados` mediumblob NOT NULL,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `imagens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `jogadores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(120) NOT NULL,
	`apelido` varchar(60),
	`numero` int,
	`posicao` enum('GOL','LAT','ZAG','VOL','MEI','ATA'),
	`foto_id` int,
	`nascimento` date,
	`whatsapp` varchar(20),
	`ativo` boolean NOT NULL DEFAULT true,
	`desde` date,
	`obs` text,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `jogadores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `locais` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nome` varchar(120) NOT NULL,
	`endereco` varchar(255),
	`bairro` varchar(80),
	`cidade` varchar(80),
	`maps_url` varchar(500),
	`tipo_campo` varchar(40),
	`obs` text,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `locais_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `participacoes` (
	`partida_id` int NOT NULL,
	`jogador_id` int NOT NULL,
	`convocado` boolean NOT NULL DEFAULT true,
	`resposta` enum('pendente','confirmado','recusou') NOT NULL DEFAULT 'pendente',
	`jogou` boolean NOT NULL DEFAULT false,
	`titular` boolean NOT NULL DEFAULT false,
	`token` varchar(40) NOT NULL,
	`respondido_em` datetime,
	CONSTRAINT `participacoes_partida_id_jogador_id_pk` PRIMARY KEY(`partida_id`,`jogador_id`),
	CONSTRAINT `participacoes_token_idx` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `partidas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`data_hora` datetime NOT NULL,
	`adversario_id` int NOT NULL,
	`local_id` int,
	`competicao_id` int,
	`mando` enum('casa','fora','neutro') NOT NULL DEFAULT 'casa',
	`status` enum('agendada','finalizada','cancelada') NOT NULL DEFAULT 'agendada',
	`gols_pro` int,
	`gols_contra` int,
	`arbitro` varchar(120),
	`melhor_em_campo_id` int,
	`resumo` text,
	`obs` text,
	`criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `partidas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `adversarios` ADD CONSTRAINT `adversarios_escudo_id_imagens_id_fk` FOREIGN KEY (`escudo_id`) REFERENCES `imagens`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `adversarios` ADD CONSTRAINT `adversarios_local_id_locais_id_fk` FOREIGN KEY (`local_id`) REFERENCES `locais`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `eventos` ADD CONSTRAINT `eventos_partida_id_partidas_id_fk` FOREIGN KEY (`partida_id`) REFERENCES `partidas`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `eventos` ADD CONSTRAINT `eventos_jogador_id_jogadores_id_fk` FOREIGN KEY (`jogador_id`) REFERENCES `jogadores`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `eventos` ADD CONSTRAINT `eventos_assistente_id_jogadores_id_fk` FOREIGN KEY (`assistente_id`) REFERENCES `jogadores`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `jogadores` ADD CONSTRAINT `jogadores_foto_id_imagens_id_fk` FOREIGN KEY (`foto_id`) REFERENCES `imagens`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `participacoes` ADD CONSTRAINT `participacoes_partida_id_partidas_id_fk` FOREIGN KEY (`partida_id`) REFERENCES `partidas`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `participacoes` ADD CONSTRAINT `participacoes_jogador_id_jogadores_id_fk` FOREIGN KEY (`jogador_id`) REFERENCES `jogadores`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `partidas` ADD CONSTRAINT `partidas_adversario_id_adversarios_id_fk` FOREIGN KEY (`adversario_id`) REFERENCES `adversarios`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `partidas` ADD CONSTRAINT `partidas_local_id_locais_id_fk` FOREIGN KEY (`local_id`) REFERENCES `locais`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `partidas` ADD CONSTRAINT `partidas_competicao_id_competicoes_id_fk` FOREIGN KEY (`competicao_id`) REFERENCES `competicoes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `partidas` ADD CONSTRAINT `partidas_melhor_em_campo_id_jogadores_id_fk` FOREIGN KEY (`melhor_em_campo_id`) REFERENCES `jogadores`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `eventos_partida_idx` ON `eventos` (`partida_id`);--> statement-breakpoint
CREATE INDEX `partidas_data_idx` ON `partidas` (`data_hora`);--> statement-breakpoint
CREATE INDEX `partidas_adv_idx` ON `partidas` (`adversario_id`);
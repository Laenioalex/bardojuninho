CREATE TABLE `acessos_admin` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(190) NOT NULL,
	`admin_id` int,
	`ip` varchar(45) NOT NULL,
	`user_agent` varchar(200),
	`sucesso` boolean NOT NULL,
	`criado_em` datetime NOT NULL,
	CONSTRAINT `acessos_admin_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `admins` ADD `sessao_versao` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `acessos_admin` ADD CONSTRAINT `acessos_admin_admin_id_admins_id_fk` FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `acessos_ip_idx` ON `acessos_admin` (`ip`,`criado_em`);--> statement-breakpoint
CREATE INDEX `acessos_email_idx` ON `acessos_admin` (`email`,`criado_em`);
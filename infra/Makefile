ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))/..)

.PHONY: up down plan ansible k8s-staging k8s-prod validate

validate:
	bash $(ROOT)/infra/scripts/validate-devsecops.sh

up:
	bash $(ROOT)/infra/scripts/up.sh

down:
	bash $(ROOT)/infra/scripts/down.sh

plan:
	bash $(ROOT)/infra/scripts/up.sh

ansible:
	cd $(ROOT)/infra/ansible && ansible-playbook -i localhost, playbook.yml

k8s-staging:
	kubectl apply -k $(ROOT)/k8s/overlays/staging

k8s-prod:
	kubectl apply -k $(ROOT)/k8s/overlays/production
